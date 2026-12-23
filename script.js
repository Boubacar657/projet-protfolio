
"use strict";

/* =========================================================
   BOUBACARIT SERVICES
   Script principal
   ========================================================= */


/* 1. OUTILS DE SÉCURITÉ */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function safeURL(value) {
    const url = String(value || "").trim();

    if (/^(https?:\/\/|mailto:|tel:|#)/i.test(url)) {
        return escapeHTML(url);
    }

    return "#";
}


/* 2. ANNÉE AUTOMATIQUE */

const yearElement = document.getElementById("year");

if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}


/* 3. MENU DE NAVIGATION MOBILE */

const menuToggle = document.getElementById("menu-toggle");
const mainNav = document.getElementById("main-nav");

if (menuToggle && mainNav) {

    menuToggle.addEventListener("click", () => {
        const isOpen = mainNav.classList.toggle("open");

        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.setAttribute(
            "aria-label",
            isOpen ? "Fermer le menu" : "Ouvrir le menu"
        );
    });

    mainNav.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            mainNav.classList.remove("open");
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Ouvrir le menu");
        });
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            mainNav.classList.remove("open");
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Ouvrir le menu");
        }
    });
}


/* 4. CHARGEMENT DES PROJETS DEPUIS DATA.JSON */

async function loadPortfolio() {

    const projectGrid = document.getElementById("project-grid");

    if (!projectGrid) {
        return;
    }

    try {
        const response = await fetch("data.json");

        if (!response.ok) {
            throw new Error(
                `Impossible de charger data.json (HTTP ${response.status}).`
            );
        }

        const data = await response.json();

        if (data.profile?.name) {
            document.title = `${data.profile.name} | BOUBACARIT SERVICES`;
        }

        const introElement = document.getElementById("intro");

        if (introElement && data.profile?.intro) {
            introElement.textContent = data.profile.intro;
        }

        const contactText = document.getElementById("contact-text");

        if (contactText && data.profile?.contactText) {
            contactText.textContent = data.profile.contactText;
        }

        const projects = Array.isArray(data.projects)
            ? data.projects
            : [];

        if (projects.length === 0) {
            projectGrid.innerHTML =
                "<p>Aucun projet n'est disponible pour le moment.</p>";
            return;
        }

        projectGrid.innerHTML = projects.map(project => {

            const title = escapeHTML(project.title || "Projet informatique");

            const description = escapeHTML(
                project.description || "Présentation du projet."
            );

            const symbol = escapeHTML(project.symbol || "</>");

            const technologies = Array.isArray(project.technologies)
                ? project.technologies
                : [];

            const technologiesHTML = technologies.map(technology => `
                <span>${escapeHTML(technology)}</span>
            `).join("");

            const projectLink = project.link ? `
                <a class="project-link"
                   href="${safeURL(project.link)}"
                   target="_blank"
                   rel="noopener noreferrer">
                    Voir le projet ↗
                </a>
            ` : "";

            return `
                <article class="project-card">
                    <div class="project-image">
                        <span class="image-code">${symbol}</span>
                    </div>

                    <div class="project-content">
                        <h3>${title}</h3>
                        <p>${description}</p>

                        <div class="project-footer">
                            <div class="project-tech">
                                ${technologiesHTML}
                            </div>
                            ${projectLink}
                        </div>
                    </div>
                </article>
            `;

        }).join("");

    } catch (error) {
        console.error("Erreur de chargement des projets :", error);

        projectGrid.innerHTML = `
            <p>Impossible de charger les projets.
            Vérifiez le fichier data.json.</p>
        `;
    }
}


/* 5. RÉCUPÉRATION DES INFORMATIONS DU FORMULAIRE */

function getFormValue(formData, form, possibleNames) {

    for (const fieldName of possibleNames) {

        const value = formData.get(fieldName);

        if (value && String(value).trim()) {
            return String(value).trim();
        }

        const element = form.querySelector(
            `[name="${fieldName}"], #${fieldName}`
        );

        if (element && element.value.trim()) {
            return element.value.trim();
        }
    }

    return "";
}


/* 6. LECTURE SÉCURISÉE DES RÉPONSES JSON */

async function readJSONResponse(response) {

    const responseText = await response.text();

    try {
        return JSON.parse(responseText);
    } catch {
        throw new Error(
            `Le serveur a renvoyé une réponse illisible (HTTP ${response.status}).`
        );
    }
}


/* 7. ENVOI DE LA NOTIFICATION SMS */

async function sendSMS(type, name, message) {

    const response = await fetch("/api/sms", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            type,
            name,
            message
        })
    });

    const result = await readJSONResponse(response);

    if (!response.ok || !result.success) {
        throw new Error(
            result.message || `Erreur SMS (HTTP ${response.status}).`
        );
    }

    return result;
}


/* 8. GESTION DES FORMULAIRES */

function setupForm(formId, statusId, successMessage, smsType = null) {

    const form = document.getElementById(formId);
    const status = document.getElementById(statusId);

    if (!form || !status) {
        return;
    }

    form.addEventListener("submit", async event => {

        event.preventDefault();

        const submitButton = form.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        const originalButtonText = submitButton
            ? (submitButton.textContent || submitButton.value)
            : "";

        const formData = new FormData(form);

        const accessKey = String(
            formData.get("access_key") || ""
        ).trim();

        if (
            !accessKey ||
            accessKey === "REMPLACER_PAR_VOTRE_CLE_WEB3FORMS"
        ) {
            status.textContent =
                "Le formulaire n'est pas configuré avec une clé Web3Forms valide.";

            status.style.color = "#f8d78a";
            return;
        }

        if (submitButton) {
            submitButton.disabled = true;

            if (submitButton.tagName === "INPUT") {
                submitButton.value = "Envoi en cours...";
            } else {
                submitButton.textContent = "Envoi en cours...";
            }
        }

        status.textContent = "Transmission de votre demande en cours...";
        status.style.color = "";

        try {

            /* ENVOI DE L'EMAIL AVEC WEB3FORMS */

            let response;

            try {
                response = await fetch(
                    "https://api.web3forms.com/submit",
                    {
                        method: "POST",
                        body: formData
                    }
                );
            } catch (networkError) {
                throw new Error(
                    "Impossible de contacter Web3Forms. Vérifiez votre connexion, votre navigateur ou le service Web3Forms."
                );
            }

            const result = await readJSONResponse(response);

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message ||
                    `Web3Forms a refusé la demande (HTTP ${response.status}).`
                );
            }

            /* ENVOI SMS UNIQUEMENT POUR CONTACT ET DEVIS */

            if (smsType) {

                const name = getFormValue(
                    formData,
                    form,
                    ["name", "quote-name", "contact-name", "fullname"]
                );

                const message = getFormValue(
                    formData,
                    form,
                    ["message", "quote-message", "contact-message"]
                );

                if (name && message) {

                    try {
                        await sendSMS(smsType, name, message);

                        status.textContent =
                            successMessage +
                            " La notification SMS a été acceptée par le service.";

                        status.style.color = "#38d99b";

                    } catch (smsError) {

                        console.error("Erreur notification SMS :", smsError);

                        status.textContent =
                            successMessage +
                            " Attention : l'e-mail est envoyé, mais la notification SMS a échoué : " +
                            smsError.message;

                        status.style.color = "#f8d78a";
                    }

                } else {

                    status.textContent =
                        successMessage +
                        " SMS non envoyé : nom ou message introuvable.";

                    status.style.color = "#f8d78a";
                }

            } else {

                status.textContent = successMessage;
                status.style.color = "#38d99b";
            }

            form.reset();

        } catch (error) {

            console.error("Erreur formulaire :", error);

            status.textContent =
                "Échec de l'envoi : " +
                (error.message || "Erreur inconnue.");

            status.style.color = "#ff8585";

        } finally {

            if (submitButton) {
                submitButton.disabled = false;

                if (submitButton.tagName === "INPUT") {
                    submitButton.value = originalButtonText;
                } else {
                    submitButton.textContent = originalButtonText;
                }
            }
        }
    });
}


/* 9. FORMULAIRE DE CONTACT */

setupForm(
    "contact-form",
    "contact-status",
    "Votre message a bien été envoyé. Merci pour votre confiance !",
    "contact"
);


/* 10. FORMULAIRE DE DEVIS */

setupForm(
    "quote-form",
    "quote-status",
    "Votre demande de devis a bien été envoyée. Merci pour votre confiance !",
    "devis"
);


/* 11. FORMULAIRE DE RENDEZ-VOUS */

setupForm(
    "appointment-form",
    "appointment-status",
    "Votre demande de rendez-vous a bien été envoyée. Nous vous recontacterons."
);


/* 12. LANCEMENT DU SITE */

loadPortfolio();
