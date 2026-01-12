export default async function handler(req, res) {
    // ตั้งค่า CORS ให้ Frontend ของเราเรียกใช้ได้
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');

    // ถ้าเป็น IP เปล่าๆ ให้ตอบกลับ
    const { ip } = req.query;
    if (!ip) {
        return res.status(400).json({ error: 'Please provide server IP' });
    }

    // จัดรูปแบบ URL ให้ถูกต้อง
    let targetUrl = ip;
    if (!targetUrl.startsWith('http')) {
        targetUrl = `http://${targetUrl}`;
    }
    // ถ้าไม่มี /players.json ต่อท้าย ให้เติมเข้าไป
    if (!targetUrl.endsWith('/players.json')) {
        // ลบ / ท้ายสุดออกก่อนถ้ามี
        targetUrl = targetUrl.replace(/\/$/, "");
        targetUrl = `${targetUrl}/players.json`;
    }

    try {
        // ดึงข้อมูล (จำลองตัวเองว่าเป็น Browser Chrome เพื่อทะลุ Cloudflare)
        const response = await fetch(targetUrl, {
            method: 'GET',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'application/json, text/plain, */*',
                'Accept-Language': 'en-US,en;q=0.9',
                'Connection': 'keep-alive'
            },
            // Timeout 5 วินาที
            signal: AbortSignal.timeout(5000)
        });

        // ถ้าเชื่อมต่อไม่ได้ หรือ Server ตอบกลับมาว่า Error
        if (!response.ok) {
            return res.status(response.status).json({ 
                error: `Server Responded with Status ${response.status}`,
                details: 'Server might be blocking requests or offline.'
            });
        }

        // อ่านข้อมูลที่ได้
        const textData = await response.text();

        // เช็คว่าโดนดักด้วย Cloudflare Challenge "Nope" หรือไม่
        if (textData.includes("Nope") || textData.includes("Just a moment")) {
             return res.status(403).json({ error: 'Server Protection Blocked (Cloudflare/DDoS Guard)' });
        }

        // แปลงเป็น JSON
        try {
            const jsonData = JSON.parse(textData);
            return res.status(200).json(jsonData);
        } catch (e) {
            return res.status(500).json({ error: 'Invalid JSON Format', raw: textData.substring(0, 100) });
        }

    } catch (error) {
        return res.status(500).json({ 
            error: 'Connection Failed', 
            message: error.message 
        });
    }
}