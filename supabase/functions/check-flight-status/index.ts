// AviationStack API - 航班状态查询Edge Function
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface FlightCheckRequest {
  flightNumber?: string;
  flightIata?: string;
  departureIata?: string;
  arrivalIata?: string;
  flightDate?: string;
}

Deno.serve(async (req) => {
  // 处理CORS预检请求
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { flightNumber, flightIata, departureIata, arrivalIata, flightDate }: FlightCheckRequest = await req.json();

    const aviationstackKey = Deno.env.get('AVIATIONSTACK_API_KEY');
    if (!aviationstackKey) {
      throw new Error('AviationStack API Key未配置（请在Supabase函数环境变量中设置 AVIATIONSTACK_API_KEY）');
    }

    // 构建查询参数
    const params = new URLSearchParams({
      access_key: aviationstackKey,
      limit: '10',
    });

    if (flightIata) {
      params.append('flight_iata', flightIata);
    }
    if (flightNumber) {
      params.append('flight_number', flightNumber);
    }
    if (departureIata) {
      params.append('dep_iata', departureIata);
    }
    if (arrivalIata) {
      params.append('arr_iata', arrivalIata);
    }
    if (flightDate) {
      params.append('flight_date', flightDate);
    }

    // 调用AviationStack API
    const apiUrl = `https://api.aviationstack.com/v1/flights?${params.toString()}`;
    console.log('调用AviationStack API:', apiUrl);

    const response = await fetch(apiUrl);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AviationStack API错误:', errorText);
      throw new Error(`AviationStack API请求失败: ${response.status}`);
    }

    const data = await response.json();

    // 检查是否有错误
    if (data.error) {
      throw new Error(data.error.message || 'AviationStack API返回错误');
    }

    // 处理航班数据
    const flights = data.data || [];
    const processedFlights = flights.map((flight: any) => ({
      flightDate: flight.flight_date,
      flightStatus: flight.flight_status,
      departure: {
        airport: flight.departure?.airport,
        iata: flight.departure?.iata,
        terminal: flight.departure?.terminal,
        gate: flight.departure?.gate,
        delay: flight.departure?.delay,
        scheduled: flight.departure?.scheduled,
        estimated: flight.departure?.estimated,
        actual: flight.departure?.actual,
      },
      arrival: {
        airport: flight.arrival?.airport,
        iata: flight.arrival?.iata,
        terminal: flight.arrival?.terminal,
        gate: flight.arrival?.gate,
        delay: flight.arrival?.delay,
        scheduled: flight.arrival?.scheduled,
        estimated: flight.arrival?.estimated,
        actual: flight.arrival?.actual,
      },
      airline: {
        name: flight.airline?.name,
        iata: flight.airline?.iata,
      },
      flight: {
        number: flight.flight?.number,
        iata: flight.flight?.iata,
      },
      live: flight.live,
    }));

    // 查找备选航班（如果当前航班延误或取消）
    let alternativeFlights = [];
    const currentFlight = processedFlights[0];
    
    if (currentFlight && (currentFlight.flightStatus === 'cancelled' || currentFlight.flightStatus === 'incident')) {
      // 查询同航线的其他航班
      if (departureIata && arrivalIata && flightDate) {
        const altParams = new URLSearchParams({
          access_key: aviationstackKey,
          dep_iata: departureIata,
          arr_iata: arrivalIata,
          flight_date: flightDate,
          flight_status: 'scheduled',
          limit: '5',
        });

        const altResponse = await fetch(`https://api.aviationstack.com/v1/flights?${altParams.toString()}`);
        if (altResponse.ok) {
          const altData = await altResponse.json();
          alternativeFlights = (altData.data || []).map((flight: any) => ({
            flightNumber: flight.flight?.iata,
            airline: flight.airline?.name,
            departure: {
              time: flight.departure?.scheduled,
              terminal: flight.departure?.terminal,
              gate: flight.departure?.gate,
            },
            arrival: {
              time: flight.arrival?.scheduled,
              terminal: flight.arrival?.terminal,
            },
            status: flight.flight_status,
          }));
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          flights: processedFlights,
          alternativeFlights,
          total: data.pagination?.total || 0,
        },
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
