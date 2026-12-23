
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

    // Fermer le menu après un clic sur un lien
    mainNav.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            mainNav.classList.remove("open");
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Ouvrir le menu");
        });
    });

    // Fermer le menu avec la touche Échap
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
            throw new Error("Impossible de charger le fichier data.json.");
        }

        const data = await response.json();

        // Mettre à jour le titre de la page
        if (data.profile?.name) {
            document.title = `${data.profile.name} | BOUBACARIT SERVICES`;
        }

        // Mettre à jour la présentation
        const introElement = document.getElementById("intro");

        if (introElement && data.profile?.intro) {
            introElement.textContent = data.profile.intro;
        }

        // Mettre à jour le texte de contact
        const contactText = document.getElementById("contact-text");

        if (contactText && data.profile?.contactText) {
            contactText.textContent = data.profile.contactText;
        }

        // Récupérer les projets
        const projects = Array.isArray(data.projects)
            ? data.projects
            : [];

        if (projects.length === 0) {
            projectGrid.innerHTML = `
                <p>Aucun projet n'est disponible pour le moment.</p>
            `;
            return;
        }

        // Afficher les projets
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

            const projectLink = project.link
                ? `
                    <a
                        class="project-link"
                        href="${safeURL(project.link)}"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Voir le projet ↗
                    </a>
                `
                : "";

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
            <p>
                Impossible de charger les projets.
                Vérifiez que le fichier data.json existe
                et que son contenu est valide.
            </p>
        `;
    }
}


/* 5. GESTION DES FORMULAIRES */

function setupForm(formId, statusId, successMessage) {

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
            ? submitButton.textContent
            : "";

        const formData = new FormData(form);

        const accessKey = formData.get("access_key");

        if (
            !accessKey ||
            accessKey === "REMPLACER_PAR_VOTRE_CLE_WEB3FORMS"
        ) {
            status.textContent =
                "Le formulaire n'est pas encore configuré. La clé Web3Forms doit être renseignée.";

            status.style.color = "#f8d78a";
            return;
        }

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Envoi en cours...";
        }

        status.textContent = "";
        status.style.color = "";

        try {

            const response = await fetch(
                "https://api.web3forms.com/submit",
                {
                    method: "POST",
                    body: formData
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Une erreur est survenue pendant l'envoi."
                );
            }

            status.textContent = successMessage;
            status.style.color = "#38d99b";

            form.reset();

        } catch (error) {

            console.error("Erreur formulaire :", error);

            status.textContent =
                "L'envoi a échoué. Vérifiez votre connexion et réessayez.";

            status.style.color = "#ff8585";

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalButtonText;
            }
        }
    });
}


/* 6. FORMULAIRE DE DEVIS */

setupForm(
    "quote-form",
    "quote-status",
    "Votre demande de devis a bien été envoyée. Merci pour votre confiance !"
);


/* 7. FORMULAIRE DE RENDEZ-VOUS */

setupForm(
    "appointment-form",
    "appointment-status",
    "Votre demande de rendez-vous a bien été envoyée. Nous vous recontacterons."
);


/* 8. LANCEMENT DU SITE */

loadPortfolio();
