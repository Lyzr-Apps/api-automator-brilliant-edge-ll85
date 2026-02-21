'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { FiTerminal, FiLayout, FiClock, FiSettings, FiCopy, FiCheck, FiExternalLink, FiChevronDown, FiChevronRight, FiSearch, FiX, FiEdit2, FiSave, FiSend, FiLoader, FiAlertCircle, FiCheckCircle, FiActivity, FiCode, FiFileText, FiShield, FiGitBranch, FiMessageSquare, FiTrash2, FiArrowLeft } from 'react-icons/fi'
import { VscCode, VscGitPullRequest, VscGithub } from 'react-icons/vsc'

// ========== CONSTANTS ==========
const ORCHESTRATOR_AGENT_ID = '699959a0938bc0103dbe0bf1'
const DELIVERY_AGENT_ID = '699959c1db37e68c87a52d6a'

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
const AUTH_TYPES = ['None', 'API Key', 'Bearer Token', 'OAuth 2.0'] as const
const LANGUAGES = ['Python', 'JavaScript', 'TypeScript', 'Go', 'Java', 'cURL'] as const

type Screen = 'workspace' | 'history' | 'settings'
type OutputTab = 'code' | 'error_handling' | 'documentation'

// ========== INTERFACES ==========
interface OrchestratorResult {
  summary: string
  code_snippet: string
  error_handling_code: string
  documentation: string
  language: string
  dependencies: string
}

interface DeliveryResult {
  github_status: string
  github_issue_url: string
  teams_status: string
  delivery_summary: string
}

interface HistoryEntry {
  id: string
  endpoint: string
  method: string
  authType: string
  language: string
  notes: string
  result: OrchestratorResult
  delivery: DeliveryResult | null
  status: 'draft' | 'pushed'
  timestamp: string
}

interface AppSettings {
  defaultRepo: string
  defaultBranch: string
  defaultTeam: string
  defaultChannel: string
  defaultLanguage: string
}

interface DeliveryFormData {
  repo: string
  branch: string
  commitMessage: string
  teamsChannel: string
}

// ========== SAMPLE DATA ==========
const SAMPLE_ORCHESTRATOR_RESULT: OrchestratorResult = {
  summary: 'Generated a complete REST API integration for the Stripe Payment Intent endpoint. The integration includes full authentication with API key, comprehensive error handling with retry logic, and detailed inline documentation.',
  code_snippet: `import requests
import json
from typing import Optional, Dict, Any

class StripePaymentClient:
    """Client for Stripe Payment Intent API."""

    BASE_URL = "https://api.stripe.com/v1"

    def __init__(self, api_key: str):
        self.api_key = api_key
        self.session = requests.Session()
        self.session.headers.update({
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/x-www-form-urlencoded"
        })

    def create_payment_intent(
        self,
        amount: int,
        currency: str = "usd",
        metadata: Optional[Dict[str, str]] = None
    ) -> Dict[str, Any]:
        """Create a new payment intent."""
        payload = {
            "amount": amount,
            "currency": currency,
        }
        if metadata:
            for key, value in metadata.items():
                payload[f"metadata[{key}]"] = value

        response = self.session.post(
            f"{self.BASE_URL}/payment_intents",
            data=payload
        )
        response.raise_for_status()
        return response.json()`,
  error_handling_code: `import time
import logging
from requests.exceptions import (
    HTTPError, ConnectionError, Timeout, RequestException
)

logger = logging.getLogger(__name__)

class StripeAPIError(Exception):
    """Custom exception for Stripe API errors."""
    def __init__(self, message: str, status_code: int = None, error_type: str = None):
        self.message = message
        self.status_code = status_code
        self.error_type = error_type
        super().__init__(self.message)

def retry_with_backoff(func, max_retries=3, base_delay=1.0):
    """Retry a function with exponential backoff."""
    for attempt in range(max_retries):
        try:
            return func()
        except (ConnectionError, Timeout) as e:
            if attempt == max_retries - 1:
                raise
            delay = base_delay * (2 ** attempt)
            logger.warning(f"Attempt {attempt + 1} failed: {e}. Retrying in {delay}s...")
            time.sleep(delay)
        except HTTPError as e:
            if e.response.status_code in (429, 500, 502, 503):
                if attempt == max_retries - 1:
                    raise
                delay = base_delay * (2 ** attempt)
                time.sleep(delay)
            else:
                raise StripeAPIError(
                    message=str(e),
                    status_code=e.response.status_code,
                    error_type="api_error"
                )`,
  documentation: `# Stripe Payment Intent Integration

## Overview
This integration provides a Python client for the Stripe Payment Intent API, enabling secure payment processing with comprehensive error handling.

## Prerequisites
- Python 3.8+
- Active Stripe account with API key
- **requests** library installed

## Quick Start

### Installation
\`\`\`bash
pip install requests
\`\`\`

### Basic Usage
\`\`\`python
from stripe_client import StripePaymentClient

client = StripePaymentClient(api_key="sk_test_...")
intent = client.create_payment_intent(amount=2000, currency="usd")
print(f"Payment Intent ID: {intent['id']}")
\`\`\`

## Authentication
The client uses Bearer Token authentication. Pass your Stripe Secret Key when initializing the client.

## Error Handling
All API errors are wrapped in \`StripeAPIError\` with status code and error type. Network errors are automatically retried with exponential backoff.`,
  language: 'Python',
  dependencies: 'requests>=2.28.0, typing-extensions>=4.0.0'
}

const SAMPLE_DELIVERY_RESULT: DeliveryResult = {
  github_status: 'Success - Issue #42 created in acme/payments-api',
  github_issue_url: 'https://github.com/acme/payments-api/issues/42',
  teams_status: 'Success - Message posted to Engineering channel',
  delivery_summary: 'Integration code committed and team notified. GitHub issue created with full documentation and code review checklist.'
}

const SAMPLE_HISTORY: HistoryEntry[] = [
  {
    id: 'hist-001',
    endpoint: 'https://api.stripe.com/v1/payment_intents',
    method: 'POST',
    authType: 'Bearer Token',
    language: 'Python',
    notes: 'Payment processing integration',
    result: SAMPLE_ORCHESTRATOR_RESULT,
    delivery: SAMPLE_DELIVERY_RESULT,
    status: 'pushed',
    timestamp: '2025-02-20T14:30:00Z'
  },
  {
    id: 'hist-002',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    method: 'POST',
    authType: 'API Key',
    language: 'TypeScript',
    notes: 'Chat completions wrapper',
    result: { ...SAMPLE_ORCHESTRATOR_RESULT, language: 'TypeScript', summary: 'Generated TypeScript integration for OpenAI Chat Completions API with streaming support and token management.' },
    delivery: null,
    status: 'draft',
    timestamp: '2025-02-19T10:15:00Z'
  },
  {
    id: 'hist-003',
    endpoint: 'https://api.github.com/repos/{owner}/{repo}/issues',
    method: 'GET',
    authType: 'Bearer Token',
    language: 'JavaScript',
    notes: 'Fetch repository issues with pagination',
    result: { ...SAMPLE_ORCHESTRATOR_RESULT, language: 'JavaScript', summary: 'JavaScript client for GitHub Issues API with pagination, filtering, and rate limit handling.' },
    delivery: null,
    status: 'draft',
    timestamp: '2025-02-18T09:00:00Z'
  }
]

// ========== HELPER FUNCTIONS ==========

function getMethodColor(method: string): string {
  switch (method.toUpperCase()) {
    case 'GET': return 'bg-green-500/20 text-green-400 border-green-500/30'
    case 'POST': return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    case 'PUT': return 'bg-orange-500/20 text-orange-400 border-orange-500/30'
    case 'PATCH': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
    case 'DELETE': return 'bg-red-500/20 text-red-400 border-red-500/30'
    default: return 'bg-muted text-muted-foreground border-border'
  }
}

function formatTimestamp(ts: string): string {
  try {
    const d = new Date(ts)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return ts
  }
}

function generateId(): string {
  return 'hist-' + Math.random().toString(36).substring(2, 11)
}

// ========== MARKDOWN RENDERER ==========

function formatInline(text: string) {
  const codeParts = text.split(/`([^`]+)`/g)
  const processedParts: React.ReactNode[] = []
  codeParts.forEach((part, ci) => {
    if (ci % 2 === 1) {
      processedParts.push(
        <code key={`c-${ci}`} className="px-1.5 py-0.5 rounded bg-muted text-primary font-mono text-xs">{part}</code>
      )
    } else {
      const boldParts = part.split(/\*\*(.*?)\*\*/g)
      if (boldParts.length === 1) {
        processedParts.push(part)
      } else {
        boldParts.forEach((bp, bi) => {
          if (bi % 2 === 1) {
            processedParts.push(<strong key={`b-${ci}-${bi}`} className="font-semibold">{bp}</strong>)
          } else {
            processedParts.push(bp)
          }
        })
      }
    }
  })
  return processedParts
}

function renderMarkdown(text: string) {
  if (!text) return null
  const lines = text.split('\n')
  const elements: React.ReactNode[] = []
  let inCodeBlock = false
  let codeBlockLines: string[] = []
  let codeBlockLang = ''

  lines.forEach((line, i) => {
    if (line.startsWith('```')) {
      if (inCodeBlock) {
        elements.push(
          <pre key={`cb-${i}`} className="bg-[hsl(231,18%,12%)] rounded-lg p-4 font-mono text-xs overflow-x-auto border border-border my-2">
            <code>{codeBlockLines.join('\n')}</code>
          </pre>
        )
        codeBlockLines = []
        codeBlockLang = ''
        inCodeBlock = false
      } else {
        inCodeBlock = true
        codeBlockLang = line.slice(3).trim()
      }
      return
    }

    if (inCodeBlock) {
      codeBlockLines.push(line)
      return
    }

    if (line.startsWith('### ')) {
      elements.push(<h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-foreground">{line.slice(4)}</h4>)
    } else if (line.startsWith('## ')) {
      elements.push(<h3 key={i} className="font-semibold text-base mt-4 mb-1 text-foreground">{line.slice(3)}</h3>)
    } else if (line.startsWith('# ')) {
      elements.push(<h2 key={i} className="font-bold text-lg mt-4 mb-2 text-foreground">{line.slice(2)}</h2>)
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(<li key={i} className="ml-4 list-disc text-sm text-foreground/90">{formatInline(line.slice(2))}</li>)
    } else if (/^\d+\.\s/.test(line)) {
      elements.push(<li key={i} className="ml-4 list-decimal text-sm text-foreground/90">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>)
    } else if (!line.trim()) {
      elements.push(<div key={i} className="h-2" />)
    } else {
      elements.push(<p key={i} className="text-sm text-foreground/90">{formatInline(line)}</p>)
    }
  })

  return <div className="space-y-1">{elements}</div>
}

// ========== ERROR BOUNDARY ==========

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ========== SUB-COMPONENTS ==========

function Sidebar({ activeScreen, onNavigate }: { activeScreen: Screen; onNavigate: (s: Screen) => void }) {
  const navItems: { id: Screen; label: string; icon: React.ReactNode }[] = [
    { id: 'workspace', label: 'Workspace', icon: <FiLayout size={20} /> },
    { id: 'history', label: 'History', icon: <FiClock size={20} /> },
    { id: 'settings', label: 'Settings', icon: <FiSettings size={20} /> },
  ]

  return (
    <div className="w-16 lg:w-60 flex-shrink-0 h-screen flex flex-col border-r border-border" style={{ backgroundColor: 'hsl(231, 18%, 12%)' }}>
      <div className="p-3 lg:p-4 flex items-center gap-3 border-b border-border">
        <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center text-primary flex-shrink-0">
          <FiTerminal size={22} />
        </div>
        <span className="hidden lg:block text-lg font-bold text-foreground tracking-tight">DevFlow AI</span>
      </div>
      <nav className="flex-1 py-4 px-2 lg:px-3 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${activeScreen === item.id ? 'bg-primary/15 text-primary shadow-sm shadow-primary/10' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'}`}
          >
            {item.icon}
            <span className="hidden lg:block">{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="p-3 lg:p-4 border-t border-border">
        <div className="hidden lg:block text-xs text-muted-foreground">
          <p className="font-medium text-foreground/70">DevFlow AI</p>
          <p className="mt-0.5">API Integration Generator</p>
        </div>
      </div>
    </div>
  )
}

function CodeBlock({ code, language }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(() => {
    if (!code) return
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {})
  }, [code])

  return (
    <div className="relative group">
      {language && (
        <div className="absolute top-3 left-4 text-xs font-mono text-muted-foreground">{language}</div>
      )}
      <button onClick={handleCopy} className="absolute top-3 right-3 p-1.5 rounded-md bg-secondary/60 text-muted-foreground hover:text-foreground hover:bg-secondary transition-all opacity-0 group-hover:opacity-100" title="Copy code">
        {copied ? <FiCheck size={14} className="text-green-400" /> : <FiCopy size={14} />}
      </button>
      <pre className="bg-[hsl(231,18%,12%)] rounded-lg p-4 pt-9 font-mono text-sm overflow-x-auto border border-border text-foreground/90 leading-relaxed">
        <code>{code || '// No code generated yet'}</code>
      </pre>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="h-4 bg-muted rounded w-3/4" />
      <div className="h-4 bg-muted rounded w-1/2" />
      <div className="h-32 bg-muted rounded" />
      <div className="h-4 bg-muted rounded w-2/3" />
      <div className="h-4 bg-muted rounded w-5/6" />
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  if (!status) return null
  const lower = status.toLowerCase()
  const isSuccess = lower.includes('success') || lower.includes('created') || lower.includes('posted')
  const isError = lower.includes('error') || lower.includes('fail')
  const colorClass = isSuccess
    ? 'bg-green-500/15 text-green-400 border-green-500/30'
    : isError
    ? 'bg-red-500/15 text-red-400 border-red-500/30'
    : 'bg-muted text-muted-foreground border-border'
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${colorClass}`}>
      {isSuccess ? <FiCheckCircle size={12} /> : isError ? <FiAlertCircle size={12} /> : <FiActivity size={12} />}
      {status}
    </span>
  )
}

function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: ORCHESTRATOR_AGENT_ID, name: 'Integration Orchestrator', purpose: 'Coordinates code generation, error handling, and documentation' },
    { id: DELIVERY_AGENT_ID, name: 'Delivery Agent', purpose: 'GitHub commits & Teams notifications' },
  ]

  return (
    <div className="bg-card rounded-[0.875rem] border border-border shadow-lg shadow-black/20 p-4">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Agent Status</h3>
      <div className="space-y-2">
        {agents.map((agent) => (
          <div key={agent.id} className="flex items-center gap-3 py-1.5">
            <div className={`w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-green-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{agent.name}</p>
              <p className="text-xs text-muted-foreground truncate">{agent.purpose}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ========== WORKSPACE SCREEN ==========

function WorkspaceScreen({
  sampleMode,
  onAddHistory,
  loadedEntry,
  onClearLoaded,
}: {
  sampleMode: boolean
  onAddHistory: (entry: HistoryEntry) => void
  loadedEntry: HistoryEntry | null
  onClearLoaded: () => void
}) {
  const [endpoint, setEndpoint] = useState('')
  const [method, setMethod] = useState<string>('POST')
  const [authType, setAuthType] = useState<string>('None')
  const [language, setLanguage] = useState<string>('Python')
  const [notes, setNotes] = useState('')

  const [generating, setGenerating] = useState(false)
  const [generationResult, setGenerationResult] = useState<OrchestratorResult | null>(null)
  const [generationError, setGenerationError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<OutputTab>('code')
  const [editMode, setEditMode] = useState<Record<OutputTab, boolean>>({ code: false, error_handling: false, documentation: false })
  const [editedContent, setEditedContent] = useState<Record<OutputTab, string>>({ code: '', error_handling: '', documentation: '' })

  const [showDeliveryPanel, setShowDeliveryPanel] = useState(false)
  const [deliveryForm, setDeliveryForm] = useState<DeliveryFormData>({ repo: '', branch: 'main', commitMessage: '', teamsChannel: '' })
  const [delivering, setDelivering] = useState(false)
  const [deliveryResult, setDeliveryResult] = useState<DeliveryResult | null>(null)
  const [deliveryError, setDeliveryError] = useState<string | null>(null)

  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  // Load entry from history
  useEffect(() => {
    if (loadedEntry) {
      setEndpoint(loadedEntry.endpoint)
      setMethod(loadedEntry.method)
      setAuthType(loadedEntry.authType)
      setLanguage(loadedEntry.language)
      setNotes(loadedEntry.notes)
      setGenerationResult(loadedEntry.result)
      setDeliveryResult(loadedEntry.delivery)
      setGenerationError(null)
      setDeliveryError(null)
      setEditedContent({
        code: loadedEntry.result?.code_snippet ?? '',
        error_handling: loadedEntry.result?.error_handling_code ?? '',
        documentation: loadedEntry.result?.documentation ?? '',
      })
      setEditMode({ code: false, error_handling: false, documentation: false })
      setShowDeliveryPanel(false)
    }
  }, [loadedEntry])

  // Sample mode
  useEffect(() => {
    if (sampleMode) {
      setEndpoint('https://api.stripe.com/v1/payment_intents')
      setMethod('POST')
      setAuthType('Bearer Token')
      setLanguage('Python')
      setNotes('Payment processing integration with Stripe')
      setGenerationResult(SAMPLE_ORCHESTRATOR_RESULT)
      setEditedContent({
        code: SAMPLE_ORCHESTRATOR_RESULT.code_snippet,
        error_handling: SAMPLE_ORCHESTRATOR_RESULT.error_handling_code,
        documentation: SAMPLE_ORCHESTRATOR_RESULT.documentation,
      })
      setDeliveryResult(SAMPLE_DELIVERY_RESULT)
    } else if (!loadedEntry) {
      setEndpoint('')
      setMethod('POST')
      setAuthType('None')
      setLanguage('Python')
      setNotes('')
      setGenerationResult(null)
      setDeliveryResult(null)
      setGenerationError(null)
      setDeliveryError(null)
      setEditedContent({ code: '', error_handling: '', documentation: '' })
    }
  }, [sampleMode, loadedEntry])

  // Load settings for defaults
  useEffect(() => {
    try {
      const saved = localStorage.getItem('devflow-settings')
      if (saved) {
        const settings: AppSettings = JSON.parse(saved)
        if (settings.defaultLanguage) setLanguage(settings.defaultLanguage)
        if (settings.defaultRepo) setDeliveryForm(prev => ({ ...prev, repo: settings.defaultRepo }))
        if (settings.defaultBranch) setDeliveryForm(prev => ({ ...prev, branch: settings.defaultBranch }))
        if (settings.defaultChannel) setDeliveryForm(prev => ({ ...prev, teamsChannel: settings.defaultChannel }))
      }
    } catch {}
  }, [])

  const handleGenerate = async () => {
    if (!endpoint.trim()) {
      setGenerationError('Please enter an endpoint URL.')
      return
    }
    setGenerating(true)
    setGenerationError(null)
    setGenerationResult(null)
    setDeliveryResult(null)
    setDeliveryError(null)
    setActiveAgentId(ORCHESTRATOR_AGENT_ID)
    setStatusMessage('Generating integration...')
    setShowDeliveryPanel(false)

    try {
      const message = `Generate API integration for: Endpoint: ${endpoint}, Method: ${method}, Auth: ${authType}, Language: ${language}${notes.trim() ? ', Notes: ' + notes.trim() : ''}`
      const result = await callAIAgent(message, ORCHESTRATOR_AGENT_ID)

      if (result.success) {
        const data = result?.response?.result || {}
        const parsed: OrchestratorResult = {
          summary: data?.summary ?? '',
          code_snippet: data?.code_snippet ?? '',
          error_handling_code: data?.error_handling_code ?? '',
          documentation: data?.documentation ?? '',
          language: data?.language ?? language,
          dependencies: data?.dependencies ?? '',
        }
        setGenerationResult(parsed)
        setEditedContent({
          code: parsed.code_snippet,
          error_handling: parsed.error_handling_code,
          documentation: parsed.documentation,
        })
        setDeliveryForm(prev => ({ ...prev, commitMessage: `feat: Add ${method} ${endpoint} integration` }))
        setStatusMessage('Integration generated successfully.')

        const entry: HistoryEntry = {
          id: generateId(),
          endpoint,
          method,
          authType,
          language,
          notes,
          result: parsed,
          delivery: null,
          status: 'draft',
          timestamp: new Date().toISOString(),
        }
        onAddHistory(entry)
      } else {
        setGenerationError(result?.error ?? 'Failed to generate integration. Please try again.')
        setStatusMessage(null)
      }
    } catch (err) {
      setGenerationError('Network error. Please check your connection and try again.')
      setStatusMessage(null)
    } finally {
      setGenerating(false)
      setActiveAgentId(null)
    }
  }

  const handleDeliver = async () => {
    if (!deliveryForm.repo.trim()) {
      setDeliveryError('Repository name is required.')
      return
    }
    setDelivering(true)
    setDeliveryError(null)
    setDeliveryResult(null)
    setActiveAgentId(DELIVERY_AGENT_ID)
    setStatusMessage('Delivering integration...')

    try {
      const currentCode = editMode.code ? editedContent.code : (generationResult?.code_snippet ?? '')
      const currentDocs = editMode.documentation ? editedContent.documentation : (generationResult?.documentation ?? '')
      const currentErrors = editMode.error_handling ? editedContent.error_handling : (generationResult?.error_handling_code ?? '')

      const message = `Deliver integration: Repository: ${deliveryForm.repo}, Branch: ${deliveryForm.branch}, Commit Message: ${deliveryForm.commitMessage}${deliveryForm.teamsChannel.trim() ? ', Teams Channel: ' + deliveryForm.teamsChannel : ''}. Code: ${currentCode}. Documentation: ${currentDocs}. Error Handling: ${currentErrors}.`
      const result = await callAIAgent(message, DELIVERY_AGENT_ID)

      if (result.success) {
        const data = result?.response?.result || {}
        const parsed: DeliveryResult = {
          github_status: data?.github_status ?? '',
          github_issue_url: data?.github_issue_url ?? '',
          teams_status: data?.teams_status ?? '',
          delivery_summary: data?.delivery_summary ?? '',
        }
        setDeliveryResult(parsed)
        setStatusMessage('Integration delivered successfully.')
      } else {
        setDeliveryError(result?.error ?? 'Delivery failed. Please try again.')
        setStatusMessage(null)
      }
    } catch {
      setDeliveryError('Network error during delivery. Please try again.')
      setStatusMessage(null)
    } finally {
      setDelivering(false)
      setActiveAgentId(null)
    }
  }

  const toggleEdit = (tab: OutputTab) => {
    setEditMode(prev => ({ ...prev, [tab]: !prev[tab] }))
  }

  const getTabContent = (tab: OutputTab): string => {
    if (editMode[tab]) return editedContent[tab]
    if (!generationResult) return ''
    switch (tab) {
      case 'code': return generationResult.code_snippet ?? ''
      case 'error_handling': return generationResult.error_handling_code ?? ''
      case 'documentation': return generationResult.documentation ?? ''
    }
  }

  const tabs: { id: OutputTab; label: string; icon: React.ReactNode }[] = [
    { id: 'code', label: 'Code', icon: <FiCode size={14} /> },
    { id: 'error_handling', label: 'Error Handling', icon: <FiShield size={14} /> },
    { id: 'documentation', label: 'Documentation', icon: <FiFileText size={14} /> },
  ]

  return (
    <div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 lg:p-6 min-h-0 overflow-y-auto">
      {/* Left Panel - Input Form */}
      <div className="w-full lg:w-[380px] flex-shrink-0 space-y-4">
        {loadedEntry && (
          <button onClick={onClearLoaded} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <FiArrowLeft size={14} />
            Back to blank form
          </button>
        )}

        <div className="bg-card rounded-[0.875rem] border border-border shadow-lg shadow-black/20 p-5">
          <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            <VscCode size={20} className="text-primary" />
            API Configuration
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Endpoint URL</label>
              <input
                type="text"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="https://api.example.com/v1/endpoint"
                className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Method</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                >
                  {HTTP_METHODS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Auth Type</label>
                <select
                  value={authType}
                  onChange={(e) => setAuthType(e.target.value)}
                  className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                >
                  {AUTH_TYPES.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Target Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Notes (optional)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional context or requirements..."
                rows={3}
                className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all resize-none"
              />
            </div>

            <button
              onClick={handleGenerate}
              disabled={generating || !endpoint.trim()}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg font-semibold py-3 text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
            >
              {generating ? (
                <>
                  <FiLoader size={16} className="animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <VscCode size={16} />
                  Generate Integration
                </>
              )}
            </button>

            {generationError && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                <FiAlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                <span>{generationError}</span>
              </div>
            )}

            {statusMessage && !generationError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-sm">
                <FiCheckCircle size={16} className="flex-shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}
          </div>
        </div>

        {/* Push & Notify */}
        {generationResult && (
          <div className="bg-card rounded-[0.875rem] border border-border shadow-lg shadow-black/20 p-5 space-y-3">
            <button
              onClick={() => setShowDeliveryPanel(!showDeliveryPanel)}
              className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-lg font-semibold py-3 text-sm transition-all duration-200 flex items-center justify-center gap-2"
            >
              <FiSend size={16} />
              Push & Notify
              {showDeliveryPanel ? <FiChevronDown size={14} /> : <FiChevronRight size={14} />}
            </button>

            {showDeliveryPanel && (
              <div className="space-y-3 pt-2 border-t border-border mt-3">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                    <span className="flex items-center gap-1.5"><VscGithub size={12} /> GitHub Repository *</span>
                  </label>
                  <input
                    type="text"
                    value={deliveryForm.repo}
                    onChange={(e) => setDeliveryForm(prev => ({ ...prev, repo: e.target.value }))}
                    placeholder="owner/repo"
                    className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                      <span className="flex items-center gap-1.5"><FiGitBranch size={12} /> Branch</span>
                    </label>
                    <input
                      type="text"
                      value={deliveryForm.branch}
                      onChange={(e) => setDeliveryForm(prev => ({ ...prev, branch: e.target.value }))}
                      placeholder="main"
                      className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                      <span className="flex items-center gap-1.5"><FiMessageSquare size={12} /> Teams Channel</span>
                    </label>
                    <input
                      type="text"
                      value={deliveryForm.teamsChannel}
                      onChange={(e) => setDeliveryForm(prev => ({ ...prev, teamsChannel: e.target.value }))}
                      placeholder="Engineering"
                      className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Commit Message</label>
                  <input
                    type="text"
                    value={deliveryForm.commitMessage}
                    onChange={(e) => setDeliveryForm(prev => ({ ...prev, commitMessage: e.target.value }))}
                    placeholder="feat: Add API integration"
                    className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                  />
                </div>
                <button
                  onClick={handleDeliver}
                  disabled={delivering || !deliveryForm.repo.trim()}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg font-semibold py-2.5 text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {delivering ? (
                    <>
                      <FiLoader size={14} className="animate-spin" />
                      Delivering...
                    </>
                  ) : (
                    <>
                      <VscGitPullRequest size={14} />
                      Confirm Delivery
                    </>
                  )}
                </button>

                {deliveryError && (
                  <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                    <FiAlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                    <span>{deliveryError}</span>
                  </div>
                )}
              </div>
            )}

            {/* Delivery Results */}
            {deliveryResult && (
              <div className="space-y-2 pt-3 border-t border-border">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Delivery Status</h4>
                {deliveryResult.github_status && (
                  <div className="flex items-start gap-2">
                    <VscGithub size={14} className="text-muted-foreground flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <StatusBadge status={deliveryResult.github_status} />
                    </div>
                  </div>
                )}
                {deliveryResult.github_issue_url && (
                  <a href={deliveryResult.github_issue_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors">
                    <FiExternalLink size={12} />
                    View GitHub Issue
                  </a>
                )}
                {deliveryResult.teams_status && (
                  <div className="flex items-start gap-2">
                    <FiMessageSquare size={14} className="text-muted-foreground flex-shrink-0 mt-0.5" />
                    <StatusBadge status={deliveryResult.teams_status} />
                  </div>
                )}
                {deliveryResult.delivery_summary && (
                  <p className="text-xs text-muted-foreground mt-1">{deliveryResult.delivery_summary}</p>
                )}
              </div>
            )}
          </div>
        )}

        <AgentStatusPanel activeAgentId={activeAgentId} />
      </div>

      {/* Right Panel - Output */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="bg-card rounded-[0.875rem] border border-border shadow-lg shadow-black/20 flex-1 flex flex-col overflow-hidden">
          {/* Summary bar */}
          {generationResult?.summary && (
            <div className="px-5 py-3 border-b border-border bg-primary/5">
              <p className="text-sm text-foreground/90">{generationResult.summary}</p>
              <div className="flex items-center gap-2 mt-2">
                {generationResult.language && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary/15 text-primary border border-primary/20">{generationResult.language}</span>
                )}
                {generationResult.dependencies && (
                  <span className="text-xs text-muted-foreground">Dependencies: {generationResult.dependencies}</span>
                )}
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="flex items-center border-b border-border px-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium transition-all border-b-2 ${activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
            <div className="flex-1" />
            {generationResult && (
              <button
                onClick={() => toggleEdit(activeTab)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary mr-2"
              >
                {editMode[activeTab] ? <><FiSave size={12} /> Save</> : <><FiEdit2 size={12} /> Edit</>}
              </button>
            )}
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-5">
            {generating ? (
              <LoadingSkeleton />
            ) : !generationResult ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-16">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                  <FiCode size={28} className="text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Ready to Generate</h3>
                <p className="text-sm text-muted-foreground max-w-md">Configure your API endpoint, select a method and language, then click "Generate Integration" to create production-ready code with error handling and documentation.</p>
              </div>
            ) : (
              <div>
                {activeTab === 'code' && (
                  editMode.code ? (
                    <textarea
                      value={editedContent.code}
                      onChange={(e) => setEditedContent(prev => ({ ...prev, code: e.target.value }))}
                      className="w-full h-[500px] bg-[hsl(231,18%,12%)] rounded-lg p-4 font-mono text-sm text-foreground/90 border border-border focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                    />
                  ) : (
                    <CodeBlock code={getTabContent('code')} language={generationResult?.language} />
                  )
                )}
                {activeTab === 'error_handling' && (
                  editMode.error_handling ? (
                    <textarea
                      value={editedContent.error_handling}
                      onChange={(e) => setEditedContent(prev => ({ ...prev, error_handling: e.target.value }))}
                      className="w-full h-[500px] bg-[hsl(231,18%,12%)] rounded-lg p-4 font-mono text-sm text-foreground/90 border border-border focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                    />
                  ) : (
                    <CodeBlock code={getTabContent('error_handling')} language={generationResult?.language} />
                  )
                )}
                {activeTab === 'documentation' && (
                  editMode.documentation ? (
                    <textarea
                      value={editedContent.documentation}
                      onChange={(e) => setEditedContent(prev => ({ ...prev, documentation: e.target.value }))}
                      className="w-full h-[500px] bg-[hsl(231,18%,12%)] rounded-lg p-4 font-mono text-sm text-foreground/90 border border-border focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                    />
                  ) : (
                    <div className="prose prose-invert max-w-none">
                      {renderMarkdown(getTabContent('documentation'))}
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ========== HISTORY SCREEN ==========

function HistoryScreen({
  history,
  sampleMode,
  onLoadEntry,
  onDeleteEntry,
}: {
  history: HistoryEntry[]
  sampleMode: boolean
  onLoadEntry: (entry: HistoryEntry) => void
  onDeleteEntry: (id: string) => void
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [filterLanguage, setFilterLanguage] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  const displayHistory = sampleMode && history.length === 0 ? SAMPLE_HISTORY : history

  const filtered = displayHistory.filter((entry) => {
    const matchesSearch = !searchQuery.trim() || entry.endpoint.toLowerCase().includes(searchQuery.toLowerCase()) || (entry.notes ?? '').toLowerCase().includes(searchQuery.toLowerCase())
    const matchesLang = filterLanguage === 'all' || entry.language === filterLanguage
    const matchesStatus = filterStatus === 'all' || entry.status === filterStatus
    return matchesSearch && matchesLang && matchesStatus
  })

  return (
    <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
          <FiClock size={22} className="text-primary" />
          Integration History
        </h2>
        <span className="text-sm text-muted-foreground">{filtered.length} integration{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Filters */}
      <div className="bg-card rounded-[0.875rem] border border-border shadow-lg shadow-black/20 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <FiSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search endpoints..."
              className="w-full bg-input border border-border rounded-lg pl-9 pr-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <FiX size={14} />
              </button>
            )}
          </div>
          <select
            value={filterLanguage}
            onChange={(e) => setFilterLanguage(e.target.value)}
            className="bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
          >
            <option value="all">All Languages</option>
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
          >
            <option value="all">All Status</option>
            <option value="draft">Draft</option>
            <option value="pushed">Pushed</option>
          </select>
        </div>
      </div>

      {/* History Cards */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <FiClock size={28} className="text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No integrations yet</h3>
          <p className="text-sm text-muted-foreground max-w-md">Start by generating your first API integration in the Workspace.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => (
            <div
              key={entry.id}
              className="bg-card rounded-[0.875rem] border border-border shadow-lg shadow-black/20 p-4 hover:border-primary/30 transition-all duration-200 cursor-pointer group"
              onClick={() => onLoadEntry(entry)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold border ${getMethodColor(entry.method)}`}>{entry.method}</span>
                    <span className="text-sm font-medium text-foreground truncate">{entry.endpoint}</span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary/15 text-primary border border-primary/20">{entry.language}</span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${entry.status === 'pushed' ? 'bg-green-500/15 text-green-400 border-green-500/30' : 'bg-muted text-muted-foreground border-border'}`}>
                      {entry.status === 'pushed' ? 'Pushed' : 'Draft'}
                    </span>
                    <span className="text-xs text-muted-foreground">{formatTimestamp(entry.timestamp)}</span>
                  </div>
                  {entry.result?.summary && (
                    <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{entry.result.summary}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteEntry(entry.id) }}
                    className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                    title="Delete"
                  >
                    <FiTrash2 size={14} />
                  </button>
                  <div className="p-1.5 rounded-md text-muted-foreground">
                    <FiChevronRight size={14} />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ========== SETTINGS SCREEN ==========

function SettingsScreen({ sampleMode }: { sampleMode: boolean }) {
  const [settings, setSettings] = useState<AppSettings>({
    defaultRepo: '',
    defaultBranch: 'main',
    defaultTeam: '',
    defaultChannel: '',
    defaultLanguage: 'Python',
  })
  const [saveStatus, setSaveStatus] = useState<string | null>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('devflow-settings')
      if (saved) {
        const parsed = JSON.parse(saved)
        setSettings(prev => ({ ...prev, ...parsed }))
      }
    } catch {}
  }, [])

  useEffect(() => {
    if (sampleMode) {
      setSettings({
        defaultRepo: 'acme/payments-api',
        defaultBranch: 'develop',
        defaultTeam: 'Engineering',
        defaultChannel: 'api-integrations',
        defaultLanguage: 'TypeScript',
      })
    }
  }, [sampleMode])

  const handleSave = () => {
    try {
      localStorage.setItem('devflow-settings', JSON.stringify(settings))
      setSaveStatus('Settings saved successfully.')
      setTimeout(() => setSaveStatus(null), 3000)
    } catch {
      setSaveStatus('Failed to save settings.')
    }
  }

  const githubConfigured = !!(settings.defaultRepo.trim())
  const teamsConfigured = !!(settings.defaultTeam.trim() && settings.defaultChannel.trim())

  return (
    <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-4 max-w-2xl">
      <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
        <FiSettings size={22} className="text-primary" />
        Settings
      </h2>

      {/* GitHub Configuration */}
      <div className="bg-card rounded-[0.875rem] border border-border shadow-lg shadow-black/20 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <VscGithub size={18} />
            GitHub Configuration
          </h3>
          <div className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${githubConfigured ? 'bg-green-400' : 'bg-yellow-400'}`} />
            <span className="text-xs text-muted-foreground">{githubConfigured ? 'Configured' : 'Not configured'}</span>
          </div>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Default Repository</label>
            <input
              type="text"
              value={settings.defaultRepo}
              onChange={(e) => setSettings(prev => ({ ...prev, defaultRepo: e.target.value }))}
              placeholder="owner/repo"
              className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Default Branch</label>
            <input
              type="text"
              value={settings.defaultBranch}
              onChange={(e) => setSettings(prev => ({ ...prev, defaultBranch: e.target.value }))}
              placeholder="main"
              className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
            />
          </div>
        </div>
      </div>

      {/* Teams Configuration */}
      <div className="bg-card rounded-[0.875rem] border border-border shadow-lg shadow-black/20 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <FiMessageSquare size={18} />
            Microsoft Teams Configuration
          </h3>
          <div className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${teamsConfigured ? 'bg-green-400' : 'bg-yellow-400'}`} />
            <span className="text-xs text-muted-foreground">{teamsConfigured ? 'Configured' : 'Not configured'}</span>
          </div>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Default Team</label>
            <input
              type="text"
              value={settings.defaultTeam}
              onChange={(e) => setSettings(prev => ({ ...prev, defaultTeam: e.target.value }))}
              placeholder="Engineering"
              className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Default Channel</label>
            <input
              type="text"
              value={settings.defaultChannel}
              onChange={(e) => setSettings(prev => ({ ...prev, defaultChannel: e.target.value }))}
              placeholder="api-integrations"
              className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
            />
          </div>
        </div>
      </div>

      {/* Language Preference */}
      <div className="bg-card rounded-[0.875rem] border border-border shadow-lg shadow-black/20 p-5 space-y-4">
        <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
          <FiCode size={18} />
          Preferences
        </h3>
        <div>
          <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Default Language</label>
          <select
            value={settings.defaultLanguage}
            onChange={(e) => setSettings(prev => ({ ...prev, defaultLanguage: e.target.value }))}
            className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Save */}
      <button
        onClick={handleSave}
        className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg font-semibold py-3 px-6 text-sm transition-all duration-200 flex items-center gap-2 shadow-lg shadow-primary/20"
      >
        <FiSave size={16} />
        Save Settings
      </button>

      {saveStatus && (
        <div className={`flex items-center gap-2 p-3 rounded-lg text-sm ${saveStatus.includes('success') ? 'bg-green-500/10 border border-green-500/20 text-green-400' : 'bg-red-500/10 border border-red-500/20 text-red-400'}`}>
          {saveStatus.includes('success') ? <FiCheckCircle size={16} /> : <FiAlertCircle size={16} />}
          {saveStatus}
        </div>
      )}
    </div>
  )
}

// ========== MAIN PAGE ==========

export default function Page() {
  const [activeScreen, setActiveScreen] = useState<Screen>('workspace')
  const [sampleMode, setSampleMode] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [loadedEntry, setLoadedEntry] = useState<HistoryEntry | null>(null)

  const handleAddHistory = useCallback((entry: HistoryEntry) => {
    setHistory(prev => [entry, ...prev])
  }, [])

  const handleDeleteHistory = useCallback((id: string) => {
    setHistory(prev => prev.filter(e => e.id !== id))
  }, [])

  const handleLoadEntry = useCallback((entry: HistoryEntry) => {
    setLoadedEntry(entry)
    setActiveScreen('workspace')
  }, [])

  const handleClearLoaded = useCallback(() => {
    setLoadedEntry(null)
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <Sidebar activeScreen={activeScreen} onNavigate={setActiveScreen} />

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-h-screen min-w-0">
          {/* Top Bar */}
          <div className="flex items-center justify-between px-4 lg:px-6 py-3 border-b border-border bg-card/50 backdrop-blur-sm">
            <h1 className="text-sm font-semibold text-foreground capitalize">{activeScreen}</h1>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground">Sample Data</span>
              <button
                onClick={() => setSampleMode(prev => !prev)}
                className={`relative w-10 h-5 rounded-full transition-all duration-300 ${sampleMode ? 'bg-primary' : 'bg-muted'}`}
                role="switch"
                aria-checked={sampleMode}
                aria-label="Toggle sample data"
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-300 ${sampleMode ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
          </div>

          {/* Screen Content */}
          {activeScreen === 'workspace' && (
            <WorkspaceScreen
              sampleMode={sampleMode}
              onAddHistory={handleAddHistory}
              loadedEntry={loadedEntry}
              onClearLoaded={handleClearLoaded}
            />
          )}
          {activeScreen === 'history' && (
            <HistoryScreen
              history={history}
              sampleMode={sampleMode}
              onLoadEntry={handleLoadEntry}
              onDeleteEntry={handleDeleteHistory}
            />
          )}
          {activeScreen === 'settings' && (
            <SettingsScreen sampleMode={sampleMode} />
          )}
        </div>
      </div>
    </ErrorBoundary>
  )
}
