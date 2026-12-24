
const http = require("node:http");

// Node.js utilise le port 3000.
// Nginx utilise le port 10000.
const PORT = process.env.API_PORT || 3000;

const server = http.createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");

    // Autoriser les requêtes provenant du Portfolio
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    // Gérer les requêtes de vérification du navigateur
    if (req.method === "OPTIONS") {
        res.writeHead(204);
        return res.end();
    }

    // Récupérer le chemin demandé
    let pathname;

    try {
        pathname = new URL(
            req.url,
            `http://${req.headers.host || "localhost"}`
        ).pathname;
    } catch (error) {
        res.writeHead(400);
        return res.end(JSON.stringify({
            success: false,
            message: "Adresse invalide"
        }));
    }

    // Vérifier que le serveur fonctionne
    if (req.method === "GET" && pathname === "/api/health") {
        res.writeHead(200);
        return res.end(JSON.stringify({
            success: true,
            message: "Serveur BOUBACARIT SERVICES opérationnel"
        }));
    }

    // Vérifier la route SMS
    if (req.method !== "POST" || pathname !== "/api/sms") {
        res.writeHead(404);
        return res.end(JSON.stringify({
            success: false,
            message: "Route introuvable"
        }));
    }

    try {
        // Lire les données envoyées par le formulaire
        let body = "";

        for await (const chunk of req) {
            body += chunk;

            if (Buffer.byteLength(body, "utf8") > 10000) {
                res.writeHead(413);
                return res.end(JSON.stringify({
                    success: false,
                    message: "Demande trop volumineuse"
                }));
            }
        }

        if (!body) {
            res.writeHead(400);
            return res.end(JSON.stringify({
                success: false,
                message: "Aucune donnée reçue"
            }));
        }

        // Convertir les données JSON
        let data;

        try {
            data = JSON.parse(body);
        } catch (error) {
            res.writeHead(400);
            return res.end(JSON.stringify({
                success: false,
                message: "Format JSON invalide"
            }));
        }

        const type = String(data.type || "").trim();
        const name = String(data.name || "").trim();
        const message = String(data.message || "").trim();

        // Vérifier le type de demande
        if (!["contact", "devis"].includes(type)) {
            res.writeHead(400);
            return res.end(JSON.stringify({
                success: false,
                message: "Type de demande invalide"
            }));
        }

        // Vérifier les informations obligatoires
        if (!name || !message) {
            res.writeHead(400);
            return res.end(JSON.stringify({
                success: false,
                message: "Nom et message obligatoires"
            }));
        }

        // Récupérer les variables sécurisées dans Render
        const key = process.env.TEXTBELT_KEY;
        const phone = process.env.TEXTBELT_PHONE;

        if (!key || !phone) {
            console.error("Configuration Textbelt manquante");

            res.writeHead(503);
            return res.end(JSON.stringify({
                success: false,
                message: "Service SMS non configuré"
            }));
        }

        // Préparer le SMS
        const smsMessage =
            `BOUBACARIT SERVICES - ${type.toUpperCase()}\n` +
            `Nom : ${name.slice(0, 80)}\n` +
            `Message : ${message.slice(0, 250)}`;

        // Préparer les données pour Textbelt
        const params = new URLSearchParams({
            phone: phone,
            message: smsMessage,
            key: key
        });

        // Envoyer le SMS avec Textbelt
        const response = await fetch("https://textbelt.com/text", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: params.toString(),
            signal: AbortSignal.timeout(15000)
        });

        // Lire la réponse de Textbelt
        const responseText = await response.text();

        let result;

        try {
            result = JSON.parse(responseText);
        } catch (error) {
            console.error("Réponse Textbelt invalide :", response.status);

            res.writeHead(502);
            return res.end(JSON.stringify({
                success: false,
                message: "Réponse invalide du service SMS"
            }));
        }

        // Afficher le diagnostic dans les logs Render
        console.log("Réponse Textbelt :", {
            httpStatus: response.status,
            success: result.success,
            error: result.error || null,
            quotaRemaining: result.quotaRemaining ?? null
        });

        // Vérifier si Textbelt accepte le SMS
        if (!response.ok || result.success !== true) {
            console.error("Erreur Textbelt :", result.error || "Erreur inconnue");

            res.writeHead(502);
            return res.end(JSON.stringify({
                success: false,
                message: "Textbelt n'a pas accepté le SMS",
                reason: result.error || "Erreur inconnue",
                quotaRemaining: result.quotaRemaining ?? null
            }));
        }

        // Confirmer la transmission du SMS
        res.writeHead(200);
        return res.end(JSON.stringify({
            success: true,
            message: "Demande SMS transmise avec succès",
            quotaRemaining: result.quotaRemaining ?? null,
            textId: result.textId ?? null
        }));

    } catch (error) {
        console.error("Erreur serveur :", error.message);

        res.writeHead(500);
        return res.end(JSON.stringify({
            success: false,
            message: "Erreur interne du serveur"
        }));
    }
});

// Démarrer Node.js uniquement sur le port API 3000
server.listen(PORT, "127.0.0.1", () => {
    console.log(`Serveur SMS BOUBACARIT SERVICES démarré sur le port ${PORT}`);
});
