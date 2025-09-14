"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Download, Github, Linkedin, Mail, MessageSquare, FileText, Chrome, Zap, GitBranch } from 'lucide-react'

function SpotlightCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [isHovered, setIsHovered] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    setMousePosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    })
  }

  return (
    <div
      ref={cardRef}
      className={`relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950/50 backdrop-blur-sm transition-all duration-300 ${className}`}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {isHovered && (
        <div
          className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `radial-gradient(600px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(14, 165, 233, 0.15), transparent 40%)`,
          }}
        />
      )}

      <div
        className={`absolute inset-0 rounded-xl transition-opacity duration-300 ${
          isHovered ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background: `radial-gradient(600px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(14, 165, 233, 0.4), transparent 40%)`,
          mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          maskComposite: "xor",
          padding: "1px",
        }}
      />

      <div className="relative z-10">{children}</div>
    </div>
  )
}

export default function LandingPage() {
  const [scrollY, setScrollY] = useState(0)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY)
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY })
    }

    window.addEventListener("scroll", handleScroll)
    window.addEventListener("mousemove", handleMouseMove)

    return () => {
      window.removeEventListener("scroll", handleScroll)
      window.removeEventListener("mousemove", handleMouseMove)
    }
  }, [])

  const handleDownload = () => {
    const downloadUrl = "/github-dev-chat-extension.zip"
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = "github-dev-chat-extension.zip"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden relative">
      <div className="fixed inset-0 opacity-15">
        <div
          className="absolute inset-0 animate-pulse"
          style={{
            backgroundImage: `
        radial-gradient(circle at 25% 25%, #1e1b4b 0%, transparent 50%),
        radial-gradient(circle at 75% 75%, #581c87 0%, transparent 50%),
        radial-gradient(circle at 50% 50%, #0c4a6e 0%, transparent 50%)
      `,
            backgroundSize: "100px 100px, 150px 150px, 200px 200px",
            animation: "dither 8s ease-in-out infinite, colorShift 12s linear infinite",
          }}
        />
      </div>

      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute w-96 h-96 rounded-full opacity-15 blur-3xl"
          style={{
            background: "radial-gradient(circle, #0ea5e9 0%, #3b82f6 50%, transparent 70%)",
            animation: "float1 20s ease-in-out infinite, colorPulse1 6s ease-in-out infinite",
          }}
        />
        <div
          className="absolute w-80 h-80 rounded-full opacity-18 blur-3xl"
          style={{
            background: "radial-gradient(circle, #8b5cf6 0%, #a855f7 50%, transparent 70%)",
            animation: "float2 25s ease-in-out infinite reverse, colorPulse2 8s ease-in-out infinite",
          }}
        />
        <div
          className="absolute w-64 h-64 rounded-full opacity-20 blur-2xl"
          style={{
            background: "radial-gradient(circle, #06b6d4 0%, #0891b2 50%, transparent 70%)",
            animation: "float3 15s ease-in-out infinite, colorPulse3 5s ease-in-out infinite",
          }}
        />
        <div
          className="absolute w-72 h-72 rounded-full opacity-12 blur-3xl"
          style={{
            background: "radial-gradient(circle, #ec4899 0%, #f97316 50%, transparent 70%)",
            animation: "float4 30s ease-in-out infinite, colorPulse4 7s ease-in-out infinite",
          }}
        />
        <div
          className="absolute w-56 h-56 rounded-full opacity-15 blur-2xl"
          style={{
            background: "radial-gradient(circle, #10b981 0%, #06b6d4 50%, transparent 70%)",
            animation: "float5 18s ease-in-out infinite reverse, colorPulse5 9s ease-in-out infinite",
          }}
        />
      </div>

      <div
        className="fixed inset-0 opacity-8"
        style={{
          backgroundImage: `
      linear-gradient(rgba(14, 165, 233, 0.8) 1px, transparent 1px),
      linear-gradient(90deg, rgba(14, 165, 233, 0.8) 1px, transparent 1px)
    `,
          backgroundSize: "50px 50px",
          animation: "gridMove 20s linear infinite, gridPulse 4s ease-in-out infinite",
        }}
      />

      <div className="fixed inset-0 opacity-10">
        <div
          className="absolute inset-0"
          style={{
            background: `
        linear-gradient(45deg, 
          transparent 0%, 
          rgba(14, 165, 233, 0.1) 25%, 
          transparent 50%, 
          rgba(139, 92, 246, 0.1) 75%, 
          transparent 100%
        )
      `,
            backgroundSize: "200% 200%",
            animation: "waveMove 15s ease-in-out infinite",
          }}
        />
      </div>

      <section className="relative min-h-screen flex items-center justify-center px-4">
        <div
          className="text-center max-w-4xl mx-auto z-10"
          style={{
            transform: `translateY(${scrollY * 0.1}px)`,
          }}
        >
          <Badge className="mb-6 bg-blue-500/10 text-cyan-300 border border-blue-500/30 hover:bg-blue-500/20 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-blue-500/25">
            <Chrome className="w-4 h-4 mr-2" />
            Chrome Extension (Manual Install)
          </Badge>

          <h1 className="text-6xl md:text-8xl font-bold mb-6 bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent animate-pulse">
            Chat Smarter with GitHub Devs
          </h1>

          <p className="text-xl md:text-2xl text-slate-300 mb-8 leading-relaxed max-w-3xl mx-auto">
            Transform GitHub repositories into meaningful conversations. Generate personalized coffee chat questions and
            project summaries that help you connect with developers on a deeper level.
          </p>
          <p className="text-lg text-orange-300 mb-8 max-w-3xl mx-auto">
            ⚠️ Currently available for manual installation only (not yet on Chrome Web Store)
          </p>

          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <Button
              onClick={handleDownload}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white px-10 py-6 text-xl font-bold rounded-lg shadow-2xl hover:shadow-blue-500/50 transition-all duration-300 transform hover:scale-110 group relative overflow-hidden border border-blue-500/50"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-purple-400 opacity-0 group-hover:opacity-20 transition-opacity duration-300" />
              <Download className="w-6 h-6 mr-3 group-hover:animate-bounce relative z-10" />
              <span className="relative z-10">Download Extension</span>
            </Button>

            <Button
              variant="outline"
              className="border-2 border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/10 hover:border-cyan-400 hover:shadow-lg hover:shadow-cyan-500/25 hover:text-cyan-300 px-10 py-6 text-xl transition-all duration-300 bg-transparent hover:scale-110"
              onClick={() => window.open('https://github.com/noahkostesku/RepoChat', '_blank')}
            >
              <Github className="w-6 h-6 mr-3" />
              View Source
            </Button>
          </div>
        </div>

        <div
          className="absolute top-20 left-10 w-24 h-24 border border-cyan-500/30 rounded-full animate-spin"
          style={{ animationDuration: "10s" }}
        />
        <div className="absolute bottom-20 right-10 w-16 h-16 border border-purple-500/30 rounded-lg animate-pulse" />
      </section>

      <section className="py-32 px-4 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
              Supercharge Your Developer Networking
            </h2>
            <p className="text-2xl text-slate-400 max-w-3xl mx-auto">
              Leverage the power of GitHub data to create meaningful connections and conversations
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: GitBranch,
                title: "Analyze GitHub Repos",
                description: "Deep dive into repository structure, technologies, and contribution patterns",
                color: "cyan",
                features: ["Tech stack detection", "Code complexity analysis", "Contribution insights"],
                gradient: "from-cyan-500 to-blue-500",
              },
              {
                icon: MessageSquare,
                title: "Ask Better Questions",
                description: "Generate personalized conversation starters based on developer interests",
                color: "purple",
                features: ["Context-aware questions", "Technical depth matching", "Interest-based topics"],
                gradient: "from-purple-500 to-pink-500",
              },
              {
                icon: FileText,
                title: "Summarize Projects",
                description: "Get concise, intelligent summaries of complex codebases and projects",
                color: "blue",
                features: ["Project overviews", "Key features extraction", "Architecture insights"],
                gradient: "from-blue-500 to-cyan-500",
              },
            ].map((feature, index) => (
              <SpotlightCard key={index} className="group hover:scale-105 transition-transform duration-300">
                <div className="p-8">
                  <div
                    className={`w-16 h-16 bg-gradient-to-r ${feature.gradient} rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-12 transition-all duration-300 shadow-lg`}
                  >
                    <feature.icon className="w-8 h-8 text-white" />
                  </div>

                  <h3 className="text-2xl font-bold text-white mb-4 group-hover:text-cyan-300 transition-colors duration-300">
                    {feature.title}
                  </h3>

                  <p className="text-slate-400 mb-6 text-lg leading-relaxed">{feature.description}</p>

                  <ul className="space-y-3">
                    {feature.features.map((item, i) => (
                      <li key={i} className="flex items-center text-slate-300">
                        <Zap className={`w-5 h-5 mr-3 text-${feature.color}-400`} />
                        <span className="text-lg">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      <section className="py-32 px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-5xl md:text-6xl font-bold mb-12 bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
            Installation Demo
          </h2>

          <SpotlightCard className="group">
            <div className="p-8">
              <div className="aspect-video bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl relative overflow-hidden border border-slate-700">
                <video 
                  className="w-full h-full object-cover rounded-lg"
                  controls
                  poster="/video-poster.jpg"
                  preload="metadata"
                >
                  <source src="/installation-demo.mp4" type="video/mp4" />
                  <source src="/installation-demo.webm" type="video/webm" />
                  <p className="text-white p-8 text-center">
                    Your browser doesn't support video playback. 
                    <br />
                    <a href="/installation-demo.mp4" className="text-cyan-400 hover:text-cyan-300 underline">
                      Download the video instead
                    </a>
                  </p>
                </video>
                
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-20 h-20 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center border-2 border-white/20">
                    <div className="w-0 h-0 border-l-[20px] border-l-white border-t-[12px] border-t-transparent border-b-[12px] border-b-transparent ml-1"></div>
                  </div>
                </div>
              </div>
              
              <div className="mt-6 text-center">
                <h3 className="text-2xl text-white mb-3 font-semibold">Manual Installation Guide</h3>
                <p className="text-slate-400 text-lg mb-4">
                  Watch this step-by-step video to learn how to install the Chrome extension manually
                </p>
                <div className="flex flex-wrap justify-center gap-4 text-sm text-slate-500">
                  <span>⏱️ 2:30 min</span>
                  <span>📺 HD Quality</span>
                  <span>🔊 Audio Guide</span>
                </div>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      <section className="py-32 px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <SpotlightCard className="group">
            <div className="p-16">
              <h2 className="text-4xl md:text-5xl font-bold mb-6 text-white group-hover:text-cyan-300 transition-colors duration-300">
                Ready to Level Up Your Developer Conversations?
              </h2>
              <p className="text-2xl text-slate-300 mb-10 leading-relaxed">
                Join the community of developers who are making more meaningful connections
              </p>

              <Button
                onClick={handleDownload}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white px-12 py-8 text-2xl font-bold rounded-xl shadow-2xl hover:shadow-blue-500/50 transition-all duration-300 transform hover:scale-110 relative overflow-hidden border border-blue-500/50"
              >
                <Download className="w-8 h-8 mr-4" />
                Download Extension
              </Button>
            </div>
          </SpotlightCard>
        </div>
      </section>

      <footer className="py-16 px-4 border-t border-slate-800 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="mb-6 md:mb-0">
              <h3 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
                GitHub Dev Chat
              </h3>
              <p className="text-slate-400 text-lg">Making developer networking smarter</p>
            </div>

            <div className="flex space-x-8">
                            <a
                href="https://github.com/noahkostesku"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-cyan-400 transition-all duration-300 transform hover:scale-125 hover:rotate-12 p-2"
              >
                <Github className="w-8 h-8" />
        </a>
        <a
                href="https://linkedin.com/in/noahkostesku"
          target="_blank"
          rel="noopener noreferrer"
                className="text-slate-400 hover:text-cyan-400 transition-all duration-300 transform hover:scale-125 hover:rotate-12 p-2"
              >
                <Linkedin className="w-8 h-8" />
        </a>
        <a
                href="mailto:noahkostesku@gmail.com"
                className="text-slate-400 hover:text-cyan-400 transition-all duration-300 transform hover:scale-125 hover:rotate-12 p-2"
              >
                <Mail className="w-8 h-8" />
              </a>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-slate-800 text-center text-slate-400 text-lg">
            <p>Copyright © 2025 Noah Kostesku. All Rights Reserved.</p>
          </div>
        </div>
      </footer>

      <style jsx>{`
  @keyframes dither {
    0%, 100% { opacity: 0.15; transform: scale(1); }
    50% { opacity: 0.25; transform: scale(1.02); }
  }

  @keyframes colorShift {
    0% { filter: hue-rotate(0deg); }
    25% { filter: hue-rotate(90deg); }
    50% { filter: hue-rotate(180deg); }
    75% { filter: hue-rotate(270deg); }
    100% { filter: hue-rotate(360deg); }
  }

  @keyframes float1 {
    0%, 100% { transform: translate(10%, 10%) scale(1); }
    25% { transform: translate(90%, 20%) scale(1.1); }
    50% { transform: translate(80%, 80%) scale(0.9); }
    75% { transform: translate(20%, 70%) scale(1.05); }
  }

  @keyframes float2 {
    0%, 100% { transform: translate(80%, 20%) scale(1); }
    25% { transform: translate(10%, 60%) scale(1.15); }
    50% { transform: translate(70%, 10%) scale(0.85); }
    75% { transform: translate(90%, 90%) scale(1.1); }
  }

  @keyframes float3 {
    0%, 100% { transform: translate(60%, 70%) scale(1); }
    25% { transform: translate(30%, 10%) scale(1.2); }
    50% { transform: translate(10%, 40%) scale(0.8); }
    75% { transform: translate(80%, 60%) scale(1.1); }
  }

  @keyframes float4 {
    0%, 100% { transform: translate(30%, 80%) scale(1); }
    25% { transform: translate(70%, 30%) scale(0.9); }
    50% { transform: translate(20%, 20%) scale(1.1); }
    75% { transform: translate(90%, 70%) scale(0.95); }
  }

  @keyframes float5 {
    0%, 100% { transform: translate(50%, 30%) scale(1); }
    25% { transform: translate(80%, 80%) scale(1.1); }
    50% { transform: translate(10%, 70%) scale(0.9); }
    75% { transform: translate(40%, 10%) scale(1.05); }
  }

  @keyframes colorPulse1 {
    0%, 100% { opacity: 0.15; }
    50% { opacity: 0.25; }
  }

  @keyframes colorPulse2 {
    0%, 100% { opacity: 0.18; }
    50% { opacity: 0.28; }
  }

  @keyframes colorPulse3 {
    0%, 100% { opacity: 0.20; }
    50% { opacity: 0.30; }
  }

  @keyframes colorPulse4 {
    0%, 100% { opacity: 0.12; }
    50% { opacity: 0.22; }
  }

  @keyframes colorPulse5 {
    0%, 100% { opacity: 0.15; }
    50% { opacity: 0.25; }
  }

  @keyframes gridMove {
    0% { transform: translate(0, 0); }
    25% { transform: translate(-25px, -25px); }
    50% { transform: translate(-50px, 0); }
    75% { transform: translate(-25px, 25px); }
    100% { transform: translate(0, 0); }
  }

  @keyframes gridPulse {
    0%, 100% { opacity: 0.08; }
    50% { opacity: 0.15; }
  }

  @keyframes waveMove {
    0% { background-position: 0% 0%; }
    25% { background-position: 100% 50%; }
    50% { background-position: 0% 100%; }
    75% { background-position: 50% 0%; }
    100% { background-position: 0% 0%; }
  }
`}</style>
    </div>
  )
}
