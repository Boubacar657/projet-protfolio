const http = require("node:http");

const PORT = process.env.API_PORT || 3000;

const server = http.createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Access-Control-Allow-Origin", "*");

    if (req.method === "GET" && req.url === "/api/health") {
        res.writeHead(200);
        return res.end(JSON.stringify({
            success: true,
            message: "Serveur BOUBACARIT SERVICES opérationnel"
        }));
    }

    if (req.method !== "POST" || req.url !== "/api/sms") {
        res.writeHead(404);
        return res.end(JSON.stringify({
            success: false,
            message: "Route introuvable"
        }));
    }

    try {
        let body = "";

        for await (const chunk of req) {
            body += chunk;
            if (body.length > 10000) {
                res.writeHead(413);
                return res.end(JSON.stringify({
                    success: false,
                    message: "Demande trop volumineuse"
                }));
            }
        }

        const data = JSON.parse(body);

        const type = String(data.type || "");
        const name = String(data.name || "").trim();
        const message = String(data.message || "").trim();

        if (!["contact", "devis"].includes(type)) {
            res.writeHead(400);
            return res.end(JSON.stringify({
                success: false,
                message: "Type de demande invalide"
            }));
        }

        if (!name || !message) {
            res.writeHead(400);
            return res.end(JSON.stringify({
                success: false,
                message: "Nom et message obligatoires"
            }));
        }

        const key = process.env.TEXTBELT_KEY;
        const phone = process.env.TEXTBELT_PHONE;

        if (!key || !phone) {
            res.writeHead(503);
            return res.end(JSON.stringify({
                success: false,
                message: "Service SMS non configuré"
            }));
        }

        const smsMessage =
            `BOUBACARIT SERVICES - ${type.toUpperCase()}\n` +
            `Nom : ${name}\n` +
            `Message : ${message.slice(0, 250)}`;

        const response = await fetch("https://textbelt.com/text", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                phone,
                message: smsMessage,
                key
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            res.writeHead(502);
            return res.end(JSON.stringify({
                success: false,
                message: "Textbelt n'a pas accepté le SMS"
            }));
        }

        res.writeHead(200);
        return res.end(JSON.stringify({
            success: true,
            message: "Demande SMS transmise"
        }));

    } catch (error) {
        console.error("Erreur serveur :", error);

        res.writeHead(500);
        return res.end(JSON.stringify({
            success: false,
            message: "Erreur interne du serveur"
        }));
    }
});

server.listen(PORT, "127.0.0.1", () => {
    console.log(`Serveur SMS démarré sur le port ${PORT}`);
});
