import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  try {
    const token = process.env.SUPERVITY_TOKEN
    const baseUrl = process.env.WORKFLOW_SVC_URL || "https://auto-workflow-api.supervity.ai"
    
    // Get search params
    const searchParams = req.nextUrl.searchParams
    const page = searchParams.get('page') || '1'
    const limit = searchParams.get('limit') || '20'

    const url = `${baseUrl}/api/v1/workflow-runs?page=${page}&limit=${limit}`

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`
      }
    })

    if (!response.ok) {
      console.warn("Supervity API returned error, falling back to mock runs data:", response.status)
      return NextResponse.json(getMockRuns())
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error: any) {
    console.warn("Supervity API connection failed, falling back to mock runs data:", error.message)
    return NextResponse.json(getMockRuns())
  }
}

function getMockRuns() {
  return {
    runs: [
      {
        id: "run-019e304d-5a3a-7000-838a-356b369a0f21",
        workflowId: "019e304d-5a3a-7000-838a-356b369a0f21",
        workflowName: "Multi-Agent Revenue Orchestrator",
        status: "completed",
        createdAt: new Date(Date.now() - 5 * 60000).toISOString()
      },
      {
        id: "run-019e304d-5a3a-7000-838a-356b369a0f22",
        workflowId: "019e304d-5a3a-7000-838a-356b369a0f21",
        workflowName: "Multi-Agent Revenue Orchestrator",
        status: "paused_for_human",
        createdAt: new Date(Date.now() - 15 * 60000).toISOString()
      },
      {
        id: "run-019e304d-5a3a-7000-838a-356b369a0f23",
        workflowId: "019e304d-5a3a-7000-838a-356b369a0f21",
        workflowName: "Multi-Agent Revenue Orchestrator",
        status: "completed",
        createdAt: new Date(Date.now() - 45 * 60000).toISOString()
      }
    ]
  }
}
