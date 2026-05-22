'use client'

import { useState, useRef, useEffect } from 'react'

type Scene = {
  id: string
  label: string
  example: string
}

const scenes: Scene[] = [
  { id: 'downward', label: '向下管理', example: '我团队里有个老员工，资历比我深，但最近工作态度消极，经常推脱任务，我该怎么处理？' },
  { id: 'upward', label: '向上汇报', example: '我的直属领导经常临时变更需求，导致我需要加班赶工，我该怎么和他沟通这个问题？' },
  { id: 'peer', label: '平级协作', example: '隔壁部门同事总是拖延给我提供数据，导致我的项目进度受影响，我该怎么协调？' },
  { id: 'team', label: '团队氛围', example: '团队里两个核心成员因为工作理念不同经常争吵，已经影响到团队氛围，我该怎么调解？' },
  { id: 'performance', label: '绩效反馈', example: '需要给一个业绩不错但团队协作能力差的员工做绩效面谈，该怎么沟通？' },
  { id: 'resignation', label: '离职处理', example: '团队核心成员突然提出离职，项目正处于关键期，我该怎么处理这个情况？' },
]

type Message = {
  id: string
  role: 'user' | 'assistant'
  content: string
  isLoading?: boolean
}

function parseResponse(content: string) {
  const sections = {
    diagnosis: '',
    actions: [] as string[],
    script: ''
  }

  const diagnosisMatch = content.match(/问题诊断[：:]\s*([\s\S]*?)(?=行动建议|行动指南|$)/i)
  if (diagnosisMatch) {
    sections.diagnosis = diagnosisMatch[1].trim()
  }

  const actionsMatch = content.match(/行动建议[：:]\s*([\s\S]*?)(?=建议话术|话术|$)/i)
  if (actionsMatch) {
    const actionsText = actionsMatch[1]
    const actionLines = actionsText.match(/[1-5][\.、）\)]\s*.+/g)
    if (actionLines) {
      sections.actions = actionLines.map(line => line.replace(/^[1-5][\.、）\)]\s*/, '').trim())
    }
  }

  const scriptMatch = content.match(/建议话术[：:]\s*([\s\S]*?)$/i)
  if (scriptMatch) {
    sections.script = scriptMatch[1].trim()
  }

  if (!sections.diagnosis && !sections.actions.length && !sections.script) {
    sections.diagnosis = content
  }

  return sections
}

function renderMarkdown(text: string) {
  if (!text) return ''

  let html = text

  // 代码块 ```code```
  html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, '<pre className="bg-gray-800 text-gray-100 p-3 rounded-lg overflow-x-auto my-2 text-sm"><code>$2</code></pre>')

  // 行内代码 `code`
  html = html.replace(/`([^`]+)`/g, '<code className="bg-gray-200 px-1.5 py-0.5 rounded text-sm">$1</code>')

  // 标题 ### ## #
  html = html.replace(/^###\s+(.+)$/gm, '<h4 className="text-base font-semibold text-gray-800 mt-3 mb-1">$1</h4>')
  html = html.replace(/^##\s+(.+)$/gm, '<h3 className="text-lg font-semibold text-gray-800 mt-4 mb-2">$1</h3>')
  html = html.replace(/^#\s+(.+)$/gm, '<h2 className="text-xl font-bold text-gray-800 mt-4 mb-2">$1</h2>')

  // 加粗 **text** 或 __text__
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong className="font-semibold">$1</strong>')
  html = html.replace(/__([^_]+)__/g, '<strong className="font-semibold">$1</strong>')

  // 斜体 *text* 或 _text_
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  html = html.replace(/_([^_]+)_/g, '<em>$1</em>')

  // 引用 > text
  html = html.replace(/^&gt;\s+(.+)$/gm, '<blockquote className="border-l-4 border-gray-300 pl-3 my-2 text-gray-600 italic">$1</blockquote>')
  html = html.replace(/^>\s+(.+)$/gm, '<blockquote className="border-l-4 border-gray-300 pl-3 my-2 text-gray-600 italic">$1</blockquote>')

  // 列表项 - 或 *
  html = html.replace(/^[-*]\s+(.+)$/gm, '<li className="ml-4 text-gray-700">$1</li>')

  // 换行
  html = html.replace(/\n/g, '<br />')

  return html
}

export default function Home() {
  const [currentScene, setCurrentScene] = useState<string>('downward')
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleExampleClick = () => {
    const scene = scenes.find(s => s.id === currentScene)
    if (scene) {
      setInputValue(scene.example)
      inputRef.current?.focus()
    }
  }

  const handleSubmit = async () => {
    if (!inputValue.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue.trim()
    }

    const loadingMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '',
      isLoading: true
    }

    setMessages(prev => [...prev, userMessage, loadingMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage.content,
          scene: currentScene
        })
      })

      const data = await response.json()

      const assistantMessage: Message = {
        id: loadingMessage.id,
        role: 'assistant',
        content: data.content || data.error || '抱歉，出现了一些问题，请稍后重试。'
      }

      setMessages(prev => prev.map(m => m.id === loadingMessage.id ? assistantMessage : m))
    } catch (error) {
      setMessages(prev => prev.map(m =>
        m.id === loadingMessage.id
          ? { ...m, isLoading: false, content: '网络错误，请检查网络连接后重试。' }
          : m
      ))
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* 导航栏 */}
      <header className="bg-primary-700 text-white shadow-lg">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
              <span className="text-primary-700 font-bold text-xl">参</span>
            </div>
            <div>
              <h1 className="text-xl font-bold">职场参谋</h1>
              <p className="text-primary-200 text-sm">遇到难题，找参谋</p>
            </div>
          </div>
        </div>
      </header>

      {/* 快捷示例按钮 */}
      <div className="bg-gray-50 border-b">
        <div className="max-w-4xl mx-auto px-4 py-2">
          <button
            onClick={handleExampleClick}
            className="text-sm text-primary-600 hover:text-primary-700 hover:underline"
          >
            💡 点击填入示例问题
          </button>
        </div>
      </div>

      {/* 场景标签栏 */}
      <div className="bg-gray-50 border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex gap-1 py-2 overflow-x-auto scrollbar-hide">
            {scenes.map(scene => (
              <button
                key={scene.id}
                onClick={() => setCurrentScene(scene.id)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                  currentScene === scene.id
                    ? 'bg-primary-700 text-white shadow-md'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                {scene.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 对话区域 */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 py-6">
          {messages.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-20 h-20 bg-primary-100 rounded-full mx-auto flex items-center justify-center mb-4">
                <span className="text-4xl">💼</span>
              </div>
              <h2 className="text-xl font-semibold text-gray-700 mb-2">选择一个场景，开始咨询</h2>
              <p className="text-gray-500">描述你遇到的职场难题，我来帮你分析</p>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map(message => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  {message.role === 'assistant' && (
                    <div className="w-10 h-10 bg-primary-700 rounded-full flex-shrink-0 flex items-center justify-center">
                      <span className="text-white font-bold">参</span>
                    </div>
                  )}

                  <div className={`max-w-[80%] ${message.role === 'user' ? 'text-right' : ''}`}>
                    {message.isLoading ? (
                      <div className="bg-gray-100 rounded-2xl px-4 py-3 inline-block">
                        <div className="flex items-center gap-2 text-gray-500">
                          <div className="flex gap-1">
                            <span className="w-2 h-2 bg-primary-400 rounded-full animate-pulse-dot"></span>
                            <span className="w-2 h-2 bg-primary-400 rounded-full animate-pulse-dot delay-100"></span>
                            <span className="w-2 h-2 bg-primary-400 rounded-full animate-pulse-dot delay-200"></span>
                          </div>
                          <span className="text-sm">参谋思考中…</span>
                        </div>
                      </div>
                    ) : message.role === 'user' ? (
                      <div className="bg-primary-700 text-white rounded-2xl px-4 py-3 inline-block text-left">
                        {message.content}
                      </div>
                    ) : (
                      <div className="bg-gray-100 rounded-2xl px-5 py-4 text-left">
                        <ResponseContent content={message.content} />
                      </div>
                    )}
                  </div>

                  {message.role === 'user' && (
                    <div className="w-10 h-10 bg-gray-300 rounded-full flex-shrink-0 flex items-center justify-center">
                      <span className="text-gray-600 font-bold">我</span>
                    </div>
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </main>

      {/* 底部输入区 */}
      <footer className="border-t bg-white shadow-lg">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex gap-3">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="描述你遇到的职场难题..."
              className="flex-1 border border-gray-300 rounded-xl px-4 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-gray-700"
              rows={2}
              disabled={isLoading}
            />
            <button
              onClick={handleSubmit}
              disabled={!inputValue.trim() || isLoading}
              className={`px-6 py-3 rounded-xl font-medium transition-all self-end ${
                inputValue.trim() && !isLoading
                  ? 'bg-primary-700 text-white hover:bg-primary-800 shadow-md'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                </span>
              ) : (
                '发送'
              )}
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2 text-center">按 Enter 发送，Shift + Enter 换行</p>
        </div>
      </footer>
    </div>
  )
}

function ResponseContent({ content }: { content: string }) {
  const sections = content.match(/问题诊断|行动建议|建议话术/i)
    ? parseResponse(content)
    : { diagnosis: content, actions: [], script: '' }

  return (
    <div className="space-y-4">
      {sections.diagnosis && (
        <div>
          <h3 className="font-semibold text-primary-700 mb-2 flex items-center gap-2">
            <span>🔍</span> 问题诊断
          </h3>
          <div
            className="text-gray-700 leading-relaxed [&_strong]:font-semibold [&_code]:bg-gray-200 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-sm [&_pre]:bg-gray-800 [&_pre]:text-gray-100 [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:overflow-x-auto [&_pre]:my-2 [&_pre]:text-sm"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(sections.diagnosis) }}
          />
        </div>
      )}

      {sections.actions.length > 0 && (
        <div>
          <h3 className="font-semibold text-primary-700 mb-2 flex items-center gap-2">
            <span>💡</span> 行动建议
          </h3>
          <ul className="space-y-2">
            {sections.actions.map((action, index) => (
              <li key={index} className="flex gap-2 text-gray-700">
                <span className="text-primary-500 font-medium">{index + 1}.</span>
                <span
                  className="[&_strong]:font-semibold"
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(action) }}
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      {sections.script && (
        <div>
          <h3 className="font-semibold text-primary-700 mb-2 flex items-center gap-2">
            <span>💬</span> 建议话术
          </h3>
          <div
            className="bg-white border-l-4 border-primary-500 rounded-r-lg p-4 text-gray-700 leading-relaxed [&_strong]:font-semibold"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(sections.script) }}
          />
        </div>
      )}
    </div>
  )
}
