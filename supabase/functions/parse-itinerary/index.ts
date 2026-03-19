// 豆包多模态API - 行程解析Edge Function
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ParseRequest {
  imageUrl?: string;
  text?: string;
}

Deno.serve(async (req) => {
  // 处理CORS预检请求
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { imageUrl, text }: ParseRequest = await req.json();

    // 构建豆包API请求
    const doubaoRequest = {
      model: 'doubao-seed-2-0-pro-260215',
      input: [
        {
          role: 'user',
          content: [] as Array<{ type: string; image_url?: string; text?: string }>,
        },
      ],
    };

    // 添加图片输入
    if (imageUrl) {
      doubaoRequest.input[0].content.push({
        type: 'input_image',
        image_url: imageUrl,
      });
    }

    // 构建提取指令
    const extractionPrompt = `请仔细分析这张行程单图片${text ? '和以下文字描述' : ''}，提取所有行程信息。

${text ? `文字描述：${text}\n\n` : ''}

请按照以下JSON格式返回结构化数据（只返回JSON，不要其他说明文字）：

{
  "itineraries": [
    {
      "type": "flight|train|hotel|meeting",
      "title": "行程标题",
      "orderNumber": "订单号",
      "startTime": "ISO 8601格式时间",
      "endTime": "ISO 8601格式时间（可选）",
      "carrier": "航司或车次",
      "flightNumber": "航班号",
      "departureLocation": "出发地",
      "departureTerminal": "出发航站楼",
      "arrivalLocation": "到达地",
      "arrivalTerminal": "到达航站楼",
      "seatNumber": "座位号",
      "hotelName": "酒店名称",
      "roomType": "房型",
      "latestCheckinTime": "最晚入住时间",
      "meetingLocation": "会议地点",
      "participants": "参会人",
      "confidence": 0.95
    }
  ]
}

注意：
1. 严格按照图片中的实际信息提取，不要推测或捏造任何数据
2. 时间必须是ISO 8601格式（如：2026-03-19T08:30:00+08:00）
3. confidence表示提取置信度（0-1之间），低于0.8的字段需要人工核对
4. 只返回JSON数据，不要包含任何其他文字`;

    doubaoRequest.input[0].content.push({
      type: 'input_text',
      text: extractionPrompt,
    });

    // 调用豆包API
    const doubaoResponse = await fetch('https://ark.cn-beijing.volces.com/api/v3/responses', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer e4a1c9c0-b779-40c4-8b02-2ed9986d9972',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(doubaoRequest),
    });

    if (!doubaoResponse.ok) {
      const errorText = await doubaoResponse.text();
      console.error('豆包API错误:', errorText);
      throw new Error(`豆包API请求失败: ${doubaoResponse.status}`);
    }

    const doubaoResult = await doubaoResponse.json();
    
    // 提取响应内容
    let parsedData;
    try {
      // 豆包API返回格式可能是 { output: { text: "..." } } 或其他格式
      const responseText = doubaoResult.output?.text || doubaoResult.output || JSON.stringify(doubaoResult);
      
      // 尝试从响应中提取JSON
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedData = JSON.parse(jsonMatch[0]);
      } else {
        parsedData = { itineraries: [], error: '未能从响应中提取有效的JSON数据' };
      }
    } catch (parseError) {
      console.error('解析豆包响应失败:', parseError);
      parsedData = { 
        itineraries: [], 
        error: '解析响应数据失败',
        rawResponse: doubaoResult 
      };
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: parsedData,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Edge Function错误:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
