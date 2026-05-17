'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Icons } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

// Types for the flowchart nodes
interface FlowNode {
  id: string
  title: string
  description: string
  type: 'agent' | 'workbench'
  icon: any
  subIcons?: any[]
  conditionLabel?: string
  status: 'idle' | 'running' | 'completed' | 'paused'
}

export default function HomePage() {
  const [isRunning, setIsRunning] = useState(false)
  const [activeStepIndex, setActiveStepIndex] = useState<number>(-1)
  const [scale, setScale] = useState<number>(0.9)
  const [demoState, setDemoState] = useState<any>({ status: 'idle', trace: [] })

  // Define the exact 7 steps from the user's diagram
  const [nodes, setNodes] = useState<FlowNode[]>([
    {
      id: 'prospect-intel',
      title: 'Prospect Intel Agent',
      description: 'Enrich and score the prospect lead based on company information and ICP rules from the Revenue Knowledge Brain.',
      type: 'agent',
      icon: Icons.brain,
      subIcons: [Icons.bot, Icons.sparkles],
      status: 'idle'
    },
    {
      id: 'crm-guardian',
      title: 'CRM Guardian Agent',
      description: 'Validate CRM data completeness and verify compliance requirements.',
      type: 'agent',
      icon: Icons.shield,
      subIcons: [Icons.bot],
      status: 'idle'
    },
    {
      id: 'crm-workbench',
      title: 'CRM Workbench',
      description: 'Route to Workbench to manually resolve missing CRM fields.',
      type: 'workbench',
      icon: Icons.user,
      conditionLabel: 'Is Dirty',
      status: 'idle'
    },
    {
      id: 'policy-sentinel',
      title: 'Policy Sentinel Agent',
      description: 'Evaluate discount and business policies using rules from the Revenue Knowledge Brain.',
      type: 'agent',
      icon: Icons.shield,
      subIcons: [Icons.bot, Icons.sparkles],
      conditionLabel: 'CRM Workbench Approved',
      status: 'idle'
    },
    {
      id: 'policy-workbench',
      title: 'Policy Workbench',
      description: 'Route to AI Workbench to manually review the discount policy.',
      type: 'workbench',
      icon: Icons.user,
      conditionLabel: 'Needs Review',
      status: 'idle'
    },
    {
      id: 'deal-composer',
      title: 'Deal Composer Agent',
      description: 'Generate proposal and SLA documents using templates from the Revenue Knowledge Brain.',
      type: 'agent',
      icon: Icons.fileText,
      subIcons: [Icons.bot, Icons.sparkles],
      conditionLabel: 'Policy Workbench Approved',
      status: 'idle'
    },
    {
      id: 'revenue-pulse',
      title: 'Revenue Pulse Agent',
      description: 'Track workflow metrics and update analytics dashboard with execution traces and approval matrices from Knowledge Brain.',
      type: 'agent',
      icon: Icons.activity,
      subIcons: [Icons.bot, Icons.trendingUp],
      status: 'idle'
    }
  ])

  // Helper to map log streams to node indexes
  const getStepIndex = (stepName: string): number => {
    const name = stepName.toLowerCase()
    if (name.includes('prospect') || name.includes('enrich') || name.includes('intel')) return 0
    if (name.includes('crm guardian') || name.includes('crm_guardian') || name.includes('guardian') || name.includes('validate crm')) return 1
    if (name.includes('crm workbench') || name.includes('crm_workbench') || name.includes('dirty')) return 2
    if (name.includes('policy sentinel') || name.includes('policy_sentinel') || name.includes('sentinel') || name.includes('discount')) return 3
    if (name.includes('policy workbench') || name.includes('policy_workbench') || name.includes('review')) return 4
    if (name.includes('deal composer') || name.includes('deal_composer') || name.includes('composer') || name.includes('proposal')) return 5
    if (name.includes('revenue pulse') || name.includes('revenue_pulse') || name.includes('pulse') || name.includes('metrics')) return 6
    return -1
  }

  // Update node statuses when activeStepIndex changes
  useEffect(() => {
    setNodes((prevNodes) =>
      prevNodes.map((node, index) => {
        if (index < activeStepIndex) {
          return { ...node, status: 'completed' }
        } else if (index === activeStepIndex) {
          // If it's a workbench, it might pause
          if (node.type === 'workbench') {
            return { ...node, status: 'paused' }
          }
          return { ...node, status: 'running' }
        } else {
          return { ...node, status: 'idle' }
        }
      })
    )
  }, [activeStepIndex])

  const startDemo = async () => {
    setIsRunning(true)
    setActiveStepIndex(0)
    setDemoState({ status: 'running', trace: [] })

    try {
      const leadData = {
        company: "Acme Corp",
        industry: "FinTech",
        employees: 240,
        lead_score: 91,
        deal_value: 75000,
        engagement_level: "High",
        simulate_crm_failure: true
      }

      const res = await fetch('/api/supervity', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(leadData)
      })

      if (!res.ok) {
        throw new Error(`API returned ${res.status}`)
      }

      if (res.body) {
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let traceList: any[] = []

        // Sequence of progress for fallback if real logs are minimal
        let currentStepIdx = 0

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value, { stream: true })
          const lines = chunk.split('\n')

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.replace('data: ', '').trim()
              if (!dataStr) continue

              try {
                const parsed = JSON.parse(dataStr)
                const logMessage = parsed.message || parsed.result || dataStr
                const stepName = parsed.step || 'Execution Step'
                
                traceList = [...traceList, { step: stepName, result: logMessage }]
                
                // Map the active step index
                const matchedIdx = getStepIndex(stepName)
                if (matchedIdx !== -1) {
                  currentStepIdx = matchedIdx
                  setActiveStepIndex(matchedIdx)
                } else {
                  // Fallback: Slowly increment step
                  if (traceList.length % 2 === 0 && currentStepIdx < 6) {
                    currentStepIdx++
                    setActiveStepIndex(currentStepIdx)
                  }
                }

                setDemoState({ status: 'running', trace: traceList })

                if (parsed.status === 'paused_for_human' || parsed.status === 'failed') {
                  // Pause at CRM Workbench (index 2)
                  setActiveStepIndex(2)
                  setDemoState({ status: 'paused_for_human', trace: traceList })
                  setIsRunning(false)
                  return
                }
              } catch (e) {
                traceList = [...traceList, { step: 'Supervity Stream', result: dataStr }]
                setDemoState({ status: 'running', trace: traceList })
              }
            }
          }
        }
      }

      setActiveStepIndex(7) // All complete
      setDemoState((prev: any) => ({ ...prev, status: 'completed' }))
    } catch (err) {
      console.error(err)
      setDemoState({ status: 'error', trace: [{ step: 'Error', result: String(err) }] })
    } finally {
      setIsRunning(false)
    }
  }

  const zoomIn = () => setScale(prev => Math.min(prev + 0.1, 1.5))
  const zoomOut = () => setScale(prev => Math.max(prev - 0.1, 0.5))
  const resetZoom = () => setScale(0.9)

  return (
    <div className="space-y-6 bg-slate-950 min-h-screen text-white p-6 md:p-8 rounded-3xl border border-white/5 relative overflow-hidden">
      
      {/* Background Dotted Matrix Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff0a_1.5px,transparent_1.5px)] [background-size:24px_24px] pointer-events-none opacity-80" />

      {/* Top Header Section */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className={cn("h-2 w-2 rounded-full", isRunning ? "bg-cyan-500 animate-pulse" : "bg-emerald-500")} />
            <span className="text-xs font-mono uppercase tracking-widest text-slate-400">
              {isRunning ? 'Workflow Running' : 'System Ready'}
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400">
            Multi-Agent Revenue Orchestrator
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Autonomous state machine coordinates specialized operators with human oversight exception paths.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button 
            onClick={startDemo} 
            disabled={isRunning} 
            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-6 py-5 rounded-xl shadow-lg shadow-indigo-500/10 font-semibold"
          >
            {isRunning ? (
              <>
                <Icons.loader className="mr-2 h-4 w-4 animate-spin" />
                Orchestrating...
              </>
            ) : 'Simulate Inbound Lead Event'}
          </Button>
        </div>
      </div>

      {/* Main Board Grid Layout */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: Stats and Real-time Console */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Stats Cards */}
          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-slate-900/60 border-white/5 backdrop-blur-xl">
              <CardContent className="p-4">
                <p className="text-xs text-slate-400 font-medium">Orchestrator Runs</p>
                <h4 className="text-2xl font-bold mt-1 text-white">14,280</h4>
              </CardContent>
            </Card>
            <Card className="bg-slate-900/60 border-white/5 backdrop-blur-xl">
              <CardContent className="p-4">
                <p className="text-xs text-slate-400 font-medium">Conversion Rate</p>
                <h4 className="text-2xl font-bold mt-1 text-emerald-400">68%</h4>
              </CardContent>
            </Card>
            <Card className="bg-slate-900/60 border-white/5 backdrop-blur-xl col-span-2">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400 font-medium">Revenue Influenced</p>
                  <h4 className="text-2xl font-bold mt-1 text-cyan-400">$8.5M</h4>
                </div>
                <Icons.trendingUp className="h-8 w-8 text-cyan-500/50" />
              </CardContent>
            </Card>
          </div>

          {/* Running Console / Log Stream */}
          <Card className="bg-slate-900/60 border-white/5 backdrop-blur-xl h-[420px] flex flex-col">
            <CardHeader className="py-4 border-b border-white/5">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-slate-200">
                <Icons.activity className="h-4 w-4 text-indigo-400" />
                Live Execution Console
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-4 space-y-3 font-mono text-xs text-slate-300">
              {demoState.trace.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-500 italic">
                  Waiting to trigger event...
                </div>
              ) : (
                demoState.trace.map((item: any, idx: number) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-2.5 rounded-lg bg-slate-950/40 border border-white/5 space-y-1"
                  >
                    <div className="flex justify-between items-center text-[10px] text-indigo-400">
                      <span>[{idx + 1}] {item.step}</span>
                      <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
                    </div>
                    <p className="text-slate-300 leading-relaxed">{item.result}</p>
                  </motion.div>
                ))
              )}
            </CardContent>
          </Card>

          {/* HIIL Notification Banner */}
          <AnimatePresence>
            {demoState.status === 'paused_for_human' && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="p-5 rounded-2xl bg-amber-950/20 border border-amber-500/30 space-y-3"
              >
                <div className="flex items-center gap-2.5">
                  <Icons.alertTriangle className="h-5 w-5 text-amber-400" />
                  <h4 className="font-bold text-white text-sm">Human Intervention Required</h4>
                </div>
                <p className="text-xs text-amber-200/80 leading-relaxed">
                  The CRM Guardian detected missing mandatory fields. The flow is safely suspended at the <strong>CRM Workbench</strong>.
                </p>
                <Button 
                  onClick={() => window.location.href = '/workbench'}
                  className="w-full bg-amber-600 hover:bg-amber-500 text-white rounded-lg py-2.5 text-xs font-semibold"
                >
                  Resolve Exceptions in Workbench
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Side: The Premium Visual Flowchart */}
        <div className="lg:col-span-8 relative rounded-2xl bg-slate-900/30 border border-white/5 overflow-hidden min-h-[700px] flex items-center justify-center p-4">
          
          {/* Dotted background specific to the canvas */}
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff04_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

          {/* Interactive Zoom Tools Panel */}
          <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2 bg-slate-950/80 border border-white/10 rounded-lg p-1.5 shadow-2xl backdrop-blur-md">
            <button onClick={zoomIn} className="p-2 hover:bg-white/5 rounded-md text-slate-400 hover:text-white transition-colors">
              <Icons.plus className="h-4 w-4" />
            </button>
            <div className="w-px h-4 bg-white/10" />
            <button onClick={zoomOut} className="p-2 hover:bg-white/5 rounded-md text-slate-400 hover:text-white transition-colors">
              <Icons.minus className="h-4 w-4" />
            </button>
            <div className="w-px h-4 bg-white/10" />
            <button onClick={resetZoom} className="p-2 hover:bg-white/5 rounded-md text-slate-400 hover:text-white transition-colors font-mono text-[10px]">
              RESET
            </button>
          </div>

          {/* Dynamic Flowchart Wrapper with Zoom and Pan Transform */}
          <div 
            className="w-full flex flex-col items-center py-8 origin-center transition-all duration-300 ease-out"
            style={{ transform: `scale(${scale})` }}
          >
            {nodes.map((node, index) => {
              const IconComponent = node.icon
              const isNodeRunning = node.status === 'running'
              const isNodeCompleted = node.status === 'completed'
              const isNodePaused = node.status === 'paused'

              return (
                <div key={node.id} className="w-full max-w-[500px] flex flex-col items-center">
                  
                  {/* Dynamic Arrow Connector with flow simulation */}
                  {index > 0 && (
                    <div className="h-16 flex flex-col items-center justify-center relative w-full">
                      {/* Dashed connector line */}
                      <div className={cn(
                        "w-[2px] h-full transition-all duration-300",
                        isNodeCompleted ? "bg-emerald-500" :
                        isNodeRunning ? "bg-gradient-to-b from-emerald-500 to-cyan-500" : "bg-white/10"
                      )} />
                      
                      {/* Flow label */}
                      {node.conditionLabel && (
                        <div className={cn(
                          "absolute px-3 py-1 rounded-full text-[10px] font-mono border backdrop-blur-md transition-all duration-300",
                          node.type === 'workbench' 
                            ? "bg-amber-950/80 border-amber-500/30 text-amber-400" 
                            : "bg-slate-900/90 border-white/10 text-slate-400",
                          isNodeCompleted && "border-emerald-500/30 text-emerald-400",
                          isNodeRunning && "border-cyan-500/30 text-cyan-400 animate-pulse"
                        )}>
                          {node.conditionLabel}
                        </div>
                      )}

                      {/* Moving flow particle */}
                      {isNodeRunning && (
                        <motion.div 
                          className="absolute w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]"
                          animate={{ y: [-32, 32] }}
                          transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                        />
                      )}
                    </div>
                  )}

                  {/* Flowchart Node Card */}
                  <motion.div 
                    className="w-full relative"
                    whileHover={{ scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  >
                    <Card className={cn(
                      "border transition-all duration-500 backdrop-blur-xl relative overflow-hidden",
                      node.type === 'workbench' 
                        ? isNodePaused 
                          ? "bg-amber-950/30 border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.2)]" 
                          : "bg-amber-950/10 border-amber-500/20"
                        : isNodeRunning
                          ? "bg-slate-900/80 border-cyan-500 shadow-[0_0_20px_rgba(34,211,238,0.25)]"
                          : isNodeCompleted
                            ? "bg-slate-900/80 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
                            : "bg-slate-900/50 border-white/5 opacity-60"
                    )}>
                      
                      {/* Active glowing ring or pulse */}
                      {isNodeRunning && (
                        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-indigo-500/10 to-transparent animate-pulse pointer-events-none" />
                      )}

                      <CardContent className="p-5 flex items-start gap-4">
                        
                        {/* Icon Slot */}
                        <div className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center border transition-all duration-500",
                          node.type === 'workbench'
                            ? isNodePaused 
                              ? "bg-amber-500/20 border-amber-500 text-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.4)]"
                              : "bg-amber-950/30 border-amber-500/30 text-amber-500/60"
                            : isNodeRunning
                              ? "bg-cyan-500/20 border-cyan-400 text-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.4)] animate-pulse"
                              : isNodeCompleted
                                ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                                : "bg-white/5 border-white/10 text-slate-500"
                        )}>
                          <IconComponent className="h-6 w-6" strokeWidth={1.5} />
                        </div>

                        {/* Node Content */}
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className={cn(
                              "text-xs font-semibold uppercase tracking-wider",
                              node.type === 'workbench' ? "text-amber-400" : "text-indigo-400"
                            )}>
                              {node.type === 'workbench' ? 'HUMAN CO-PILOT' : 'AI OPERATOR'}
                            </span>
                            
                            {/* Sub Icons Badges */}
                            {node.subIcons && (
                              <div className="flex items-center gap-1.5">
                                {node.subIcons.map((SubIcon, sIdx) => (
                                  <div key={sIdx} className="p-1 rounded bg-white/5 border border-white/10 text-slate-400">
                                    <SubIcon className="h-3 w-3" />
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <h3 className={cn(
                            "text-base font-bold transition-all duration-300",
                            isNodeRunning ? "text-cyan-400" :
                            isNodeCompleted ? "text-emerald-400" : "text-white"
                          )}>
                            {node.title}
                          </h3>
                          
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {node.description}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                </div>
              )
            })}
          </div>
        </div>

      </div>
    </div>
  )
}
