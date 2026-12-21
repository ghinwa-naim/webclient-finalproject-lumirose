"use strict";

document.addEventListener("DOMContentLoaded", () => {
    // Helpers
    const $ = (selector, root = document) => root.querySelector(selector);

    function showMessage(element, message, type = "success") {
        if (!element) return;
        element.textContent = message;
        element.setAttribute("role", "status");
        element.setAttribute("aria-live", "polite");
        element.classList.remove("message-success", "message-error");
        element.classList.add(type === "error" ? "message-error" : "message-success");
        element.style.marginTop = "14px";
        element.style.fontSize = "0.88rem";
        element.style.fontWeight = "500";
    }

    function getStoredJSON(key, fallback = []) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return Array.isArray(value) ? value : fallback;
        } catch {
            return fallback;
        }
    }

    function normalizeEmail(email) {
        return email.trim().toLowerCase();
    }

    // Add subtle entrance effect to sections/cards (respects reduced motion).
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!prefersReducedMotion && "IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries, currentObserver) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    currentObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });

        document.querySelectorAll(
            ".product-card, .feature, .section-heading, .contact-form-container"
        ).forEach(element => {
            element.classList.add("reveal-on-scroll");
            observer.observe(element);
        });
    }

    // Highlight the navigation link for the current page.
    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll("header nav a").forEach(link => {
        const linkPage = (link.getAttribute("href") || "").split("#")[0];
        if (linkPage === currentPage) {
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        }
    });

    // Newsletter: stores email locally for this browser demo.
    const newsletterForm = $("#newsletterForm");
    if (newsletterForm) {
        newsletterForm.addEventListener("submit", event => {
            event.preventDefault();

            const emailInput = $("#email", newsletterForm);
            const message = $("#message");
            if (!emailInput || !emailInput.checkValidity()) {
                emailInput?.reportValidity();
                return;
            }

            const email = normalizeEmail(emailInput.value);
            const subscribers = getStoredJSON("lumirose_newsletter_emails");

            if (subscribers.includes(email)) {
                showMessage(message, "You are already subscribed. Thank you for being part of Lumirose!");
                return;
            }

            subscribers.push(email);
            try {
                localStorage.setItem("lumirose_newsletter_emails", JSON.stringify(subscribers));
                showMessage(message, "Thank you! You have been added to the Lumirose newsletter demo.");
                newsletterForm.reset();
            } catch {
                showMessage(message, "Your browser could not save this subscription. Please try again.", "error");
            }
        });
    }

    // Contact form: validates and displays a demo confirmation.
    const contactForm = $("#contactForm");
    if (contactForm) {
        contactForm.addEventListener("submit", event => {
            event.preventDefault();

            if (!contactForm.checkValidity()) {
                contactForm.reportValidity();
                return;
            }

            const status = $("#contactMessageStatus");
            const name = $("#contactName")?.value.trim() || "there";
            showMessage(
                status,
                `Thank you, ${name}! Your message is ready. This demo does not send messages yet.`
            );
            contactForm.reset();
        });
    }

    // Sign-up form: checks matching passwords and saves a demo account.
    const signupForm = $("#signupForm");
    if (signupForm) {
        signupForm.addEventListener("submit", event => {
            event.preventDefault();

            if (!signupForm.checkValidity()) {
                signupForm.reportValidity();
                return;
            }

            const fullName = $("#fullname")?.value.trim() || "";
            const email = normalizeEmail($("#email")?.value || "");
            const phone = $("#phone")?.value.trim() || "";
            const password = $("#password")?.value || "";
            const confirmPassword = $("#confirmPassword")?.value || "";
            const terms = $("#terms");
            const message = $("#signupMessage");

            if (password !== confirmPassword) {
                showMessage(message, "Your passwords do not match. Please check them.", "error");
                $("#confirmPassword")?.focus();
                return;
            }

            if (password.length < 8) {
                showMessage(message, "Please choose a password with at least 8 characters.", "error");
                $("#password")?.focus();
                return;
            }

            if (terms && !terms.checked) {
                showMessage(message, "Please agree to the Terms and Conditions to continue.", "error");
                terms.focus();
                return;
            }

            const accounts = getStoredJSON("lumirose_demo_accounts");
            if (accounts.some(account => account.email === email)) {
                showMessage(message, "An account with this email already exists in this demo.", "error");
                $("#email")?.focus();
                return;
            }

            // Demo-only storage: never store real passwords in localStorage.
            // This sample stores only account profile details.
            accounts.push({ fullName, email, phone, createdAt: new Date().toISOString() });

            try {
                localStorage.setItem("lumirose_demo_accounts", JSON.stringify(accounts));
                showMessage(message, "Your demo account profile has been created! You can now sign in.");
                signupForm.reset();
            } catch {
                showMessage(message, "Unable to save your demo account in this browser.", "error");
            }
        });

        // Live password-match hint.
        const password = $("#password");
        const confirmPassword = $("#confirmPassword");
        if (password && confirmPassword) {
            const checkMatch = () => {
                if (!confirmPassword.value) {
                    confirmPassword.setCustomValidity("");
                } else if (password.value !== confirmPassword.value) {
                    confirmPassword.setCustomValidity("Passwords do not match.");
                } else {
                    confirmPassword.setCustomValidity("");
                }
            };
            password.addEventListener("input", checkMatch);
            confirmPassword.addEventListener("input", checkMatch);
        }
    }

    // Sign-in: checks the profile exists in the demo browser storage.
    const signinForm = $("#signinForm");
    if (signinForm) {
        signinForm.addEventListener("submit", event => {
            event.preventDefault();

            if (!signinForm.checkValidity()) {
                signinForm.reportValidity();
                return;
            }

            const email = normalizeEmail($("#signinEmail")?.value || "");
            const message = $("#signinMessage");
            const accounts = getStoredJSON("lumirose_demo_accounts");
            const account = accounts.find(item => item.email === email);

            if (!account) {
                showMessage(
                    message,
                    "We couldn't find a demo account for this email. Please create an account first.",
                    "error"
                );
                return;
            }

            const rememberMe = $("#rememberMe");
            if (rememberMe?.checked) {
                try {
                    localStorage.setItem("lumirose_demo_remembered_email", email);
                } catch {
                    // The sign-in demo can still continue if storage is blocked.
                }
            } else {
                try {
                    localStorage.removeItem("lumirose_demo_remembered_email");
                } catch {
                    // Ignore unavailable storage.
                }
            }

            showMessage(message, `Welcome back, ${account.fullName}! This is a front-end sign-in demo.`);
        });

        // Prefill email if "Remember Me" was selected earlier.
        const rememberedEmail = (() => {
            try {
                return localStorage.getItem("lumirose_demo_remembered_email");
            } catch {
                return null;
            }
        })();

        if (rememberedEmail && $("#signinEmail")) {
            $("#signinEmail").value = rememberedEmail;
            const rememberMe = $("#rememberMe");
            if (rememberMe) rememberMe.checked = true;
        }

        // Demo password recovery: gives guidance, does not send an email.
        const forgotPassword = $("#forgotPassword");
        if (forgotPassword) {
            forgotPassword.addEventListener("click", event => {
                event.preventDefault();
                const email = normalizeEmail($("#signinEmail")?.value || "");
                const message = $("#signinMessage");

                if (!email) {
                    showMessage(message, "Enter your email address first. Password recovery needs a backend.", "error");
                    $("#signinEmail")?.focus();
                    return;
                }

                showMessage(
                    message,
                    "Password recovery is not connected yet. In a live site, this would send a secure reset link."
                );
            });
        }
    }
});
