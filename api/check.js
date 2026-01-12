export default async function handler(req, res) {
    // CORS Headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const { ip } = req.query;
    if (!ip) return res.status(400).json({ error: 'Missing IP Address' });

    // Format URL
    let targetUrl = ip.trim();
    if (!targetUrl.startsWith('http')) targetUrl = `http://${targetUrl}`;
    if (!targetUrl.includes('.json')) targetUrl = targetUrl.replace(/\/$/, "") + '/players.json';

    try {
        // Fetch with Timeout & User-Agent Spoofing
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);

        const response = await fetch(targetUrl, {
            method: 'GET',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'application/json'
            },
            signal: controller.signal
        });

        clearTimeout(timeout);

        if (!response.ok) throw new Error(`Server returned ${response.status}`);

        const data = await response.json();
        return res.status(200).json(data);

    } catch (error) {
        return res.status(500).json({ 
            error: 'Connection Failed', 
            details: error.name === 'AbortError' ? 'Timeout' : error.message 
        });
    }
}
