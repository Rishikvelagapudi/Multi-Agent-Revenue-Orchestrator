import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest, { params }: { params: { formId: string } }) {
  try {
    const token = process.env.SUPERVITY_TOKEN
    const baseUrl = process.env.WORKFLOW_SVC_URL || "https://auto-workflow-api.supervity.ai"
    
    const response = await fetch(`${baseUrl}/api/v1/user-forms/${params.formId}`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`
      }
    })

    if (!response.ok) {
      const errText = await response.text()
      console.error("Supervity API Error:", response.status, errText)
      return NextResponse.json({ error: `Supervity API returned ${response.status}`, details: errText }, { status: response.status })
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error: any) {
    console.error("Supervity Proxy Error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
