// 豆包多模态API - 行程解析Edge Function
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ParseRequest {
  imageUrl?: string;
  text?: string;
}

function getResponsesApiOutputText(result: any): string | null {
  if (typeof result?.output_text === 'string' && result.output_text.trim()) {
    return result.output_text;
  }

  const output = result?.output;

  if (typeof output === 'string') {
    return output.trim() ? output : null;
  }

  if (typeof output?.text === 'string' && output.text.trim()) {
    return output.text;
  }

  if (Array.isArray(output)) {
    const parts: string[] = [];
    for (const item of output) {
      if (typeof item?.text === 'string') {
        parts.push(item.text);
        continue;
      }
      const content = item?.content;
      if (Array.isArray(content)) {
        for (const c of content) {
          if (typeof c?.text === 'string') {
            parts.push(c.text);
          }
        }
      }
    }
    const joined = parts.join('\n').trim();
    return joined ? joined : null;
  }

  return null;
}

function jsonResponse(body: object, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let imageUrl: string | undefined;
  let text: string | undefined;
  try {
    const body = await req.json();
    imageUrl = body?.imageUrl;
    text = body?.text;
  } catch {
    return jsonResponse(
      { success: false, error: '请求体无效，需要 JSON 格式的 { imageUrl?, text? }' },
      400
    );
  }

  try {
    const doubaoApiKey = Deno.env.get('DOUBAO_API_KEY');
    if (!doubaoApiKey) {
      return jsonResponse({
        success: false,
        error: '豆包API Key未配置。请在 Supabase 控制台 → Edge Functions → parse-itinerary → Secrets 中设置 DOUBAO_API_KEY',
      }, 200);
    }

    // 构建豆包API请求
    const doubaoRequest = {
      model: 'doubao-seed-2-0-pro-260215',
      thinking: { type: 'disabled' },
      stream: false,
      text: {
        format: { type: 'json_object' },
      },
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

    // 无图片且无文字时无法解析
    if (!imageUrl && !text?.trim()) {
      return jsonResponse({
        success: true,
        data: { itineraries: [], error: '请上传行程单图片或输入文字描述' },
      }, 200);
    }

    const now = new Date();
    const todayISO = now.toISOString().slice(0, 10);

    const jsonSchemaTip = `请按照以下JSON格式返回结构化数据（只返回JSON，不要其他说明文字）：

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

注意：时间必须为 ISO 8601（如 2026-03-19T20:00:00+08:00）；confidence 为置信度 0-1；只返回 JSON。`;

    // 纯文字（自然语言）与「图片+文字」使用不同提示
    const extractionPrompt = imageUrl
      ? `请仔细分析这张行程单图片${text ? '和以下文字补充' : ''}，提取所有行程信息。
${text ? `文字补充：${text}\n\n` : ''}
${jsonSchemaTip}
严格按照图片中的实际信息提取，不要捏造。`
      : `根据以下用户的自然语言描述，提取并整理为一条或多条行程。用户可能用口语描述，例如：
- 「今晚8点我会住在南京新街口的汉庭酒店」→ 酒店行程，入住时间今天20:00，酒店名汉庭，地点南京新街口
- 「明天下午3点北京飞上海」→ 航班行程
- 「周二上午10点会议室A开会」→ 会议行程

用户描述：
${text}

当前日期（用于推断「今晚」「明天」等）：${todayISO}，请将相对时间转为东八区 ISO 8601 时间（如 2026-03-19T20:00:00+08:00）。若无法推断具体日期则用当前日期。

${jsonSchemaTip}
至少返回一条行程；若无法从描述中识别任何行程，返回 itineraries: []。`;

    doubaoRequest.input[0].content.push({
      type: 'input_text',
      text: extractionPrompt,
    });

    // 调用豆包API
    const doubaoResponse = await fetch('https://ark.cn-beijing.volces.com/api/v3/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${doubaoApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(doubaoRequest),
    });

    if (!doubaoResponse.ok) {
      const errorText = await doubaoResponse.text();
      console.error('豆包API错误:', errorText);
      const msg = `豆包API请求失败: ${doubaoResponse.status}${errorText ? ` - ${errorText.slice(0, 200)}` : ''}`;
      return jsonResponse({ success: false, error: msg }, 200);
    }

    const doubaoResult = await doubaoResponse.json();
    
    // 提取响应内容
    let parsedData;
    try {
      const responseText =
        getResponsesApiOutputText(doubaoResult) ??
        (typeof doubaoResult === 'string' ? doubaoResult : JSON.stringify(doubaoResult));

      // json_object 模式下应当是纯 JSON；这里优先直接 parse
      try {
        parsedData = JSON.parse(responseText);
      } catch {
        // 兼容：偶尔模型会包裹解释文字，退化到提取 JSON 片段
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedData = JSON.parse(jsonMatch[0]);
        } else {
          parsedData = { itineraries: [], error: '未能从响应中提取有效的JSON数据' };
        }
      }
    } catch (parseError) {
      console.error('解析豆包响应失败:', parseError);
      parsedData = { 
        itineraries: [], 
        error: '解析响应数据失败',
        rawResponse: doubaoResult 
      };
    }

    return jsonResponse({ success: true, data: parsedData });
  } catch (error) {
    console.error('Edge Function错误:', error);
    const message = error instanceof Error ? error.message : '未知错误';
    return jsonResponse({ success: false, error: message }, 500);
  }
});
