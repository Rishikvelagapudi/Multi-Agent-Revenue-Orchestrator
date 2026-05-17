import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const data = await req.json()
    
    // Create FormData for the Supervity API
    const formData = new FormData()
    formData.append('workflowId', '019e304d-5a3a-7000-838a-356b369a0f21')
    formData.append('inputs[lead_id]', data.lead_id || 'LD-827')
    formData.append('inputs[company]', data.company || 'Acme Corp')
    formData.append('inputs[industry]', data.industry || 'FinTech')
    formData.append('inputs[lead_score]', String(data.lead_score || 91))
    formData.append('inputs[employees]', String(data.employees || 240))
    formData.append('inputs[deal_value]', String(data.deal_value || 72000))
    formData.append('inputs[engagement_level]', data.engagement_level || 'High')
    formData.append('inputs[simulate_crm_failure]', data.simulate_crm_failure ? 'true' : 'false')
    
    // Add a dummy text file to satisfy pricing_pdf requirement
    const dummyBlob = new Blob(['Sample Pricing Data'], { type: 'text/plain' })
    formData.append('inputs[pricing_pdf]', dummyBlob, 'pricing.txt')

    // The user provided token via ENV
    const token = process.env.SUPERVITY_TOKEN
    const baseUrl = process.env.WORKFLOW_SVC_URL || "https://auto-workflow-api.supervity.ai"

    console.log("Calling Supervity API with Workflow ID 019e304d-5a3a-7000-838a-356b369a0f21...")

    const response = await fetch(`${baseUrl}/api/v1/workflow-runs/execute/stream`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "x-source": "v1",
      },
      body: formData,
    })

    if (!response.ok) {
      const errText = await response.text()
      console.error("Supervity API Error:", response.status, errText)
      return NextResponse.json({ error: `Supervity API returned ${response.status}`, details: errText }, { status: response.status })
    }

    // Proxy the Server-Sent Events stream back to the client
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader()
        if (!reader) {
          controller.close()
          return
        }
        
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          controller.enqueue(value)
        }
        controller.close()
      }
    })

    return new NextResponse(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })

  } catch (error: any) {
    console.error("Supervity Proxy Error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
