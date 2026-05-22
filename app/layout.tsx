import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '职场参谋 - 遇到难题，找参谋',
  description: '帮助职场人处理管理难题和人际沟通的智能顾问',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body className="bg-white text-gray-900 antialiased">
        {children}
      </body>
    </html>
  )
}
