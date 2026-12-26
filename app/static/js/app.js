(() => {
    "use strict";

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let toastTimer = null;

    function showToast(msg) {
        const el = document.getElementById("toast");
        if (!el) return;
        el.textContent = msg;
        el.hidden = false;
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => { el.hidden = true; }, 2200);
    }

    function openInquiry(subjectText) {
        const section = document.getElementById("contact");
        const subjectEl = document.getElementById("contact-subject");
        const msgEl = document.getElementById("contact-message");
        if (subjectEl && subjectText) {
            subjectEl.value = subjectText;
            subjectEl.classList.remove("is-invalid");
            const err = document.getElementById("error-subject");
            if (err) err.textContent = "";
        }
        section?.scrollIntoView({ behavior: "smooth", block: "start" });
        window.setTimeout(() => msgEl?.focus({ preventScroll: true }), 450);
        showToast("Subject pre-filled in contact form");
    }

    function initModes() {
        const root = document.documentElement;
        const modes = [
            { id: "toggle-text", cls: "is-text", key: "pt-text", shortcut: "t", label: "Text mode" },
            { id: "toggle-dark", cls: "is-dark", key: "pt-dark", shortcut: "d", label: "Dark mode" },
            { id: "toggle-mono", cls: "is-mono", key: "pt-mono", shortcut: "m", label: "Monochrome" },
        ];

        const sync = (mode, on) => {
            const btn = document.getElementById(mode.id);
            if (!btn) return;
            btn.setAttribute("aria-pressed", String(on));
            const state = btn.querySelector("[data-state]");
            if (state) state.textContent = on ? "Y" : "N";
        };

        const toggle = (mode, announce = true) => {
            const next = !root.classList.contains(mode.cls);
            root.classList.toggle(mode.cls, next);
            sync(mode, next);
            try { window.localStorage.setItem(mode.key, next ? "1" : "0"); } catch {}
            if (announce) showToast(`${mode.label}: ${next ? "ON" : "OFF"}`);
        };

        modes.forEach((mode) => {
            sync(mode, root.classList.contains(mode.cls));
            document.getElementById(mode.id)?.addEventListener("click", () => toggle(mode));
        });

        document.querySelectorAll("[data-proxy-toggle]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const mode = modes.find((m) => m.id === btn.getAttribute("data-proxy-toggle"));
                if (mode) toggle(mode);
            });
        });

        document.addEventListener("keydown", (event) => {
            if (event.metaKey || event.ctrlKey || event.altKey) return;
            const tag = event.target?.tagName?.toLowerCase();
            if (tag === "input" || tag === "textarea" || tag === "select" || event.target?.isContentEditable) return;
            const modal = document.getElementById("project-modal");
            if (modal && !modal.hidden) return;
            const match = modes.find((m) => m.shortcut === event.key.toLowerCase());
            if (match) toggle(match);
        });
    }

    function initScrollFX() {
        const progress = document.getElementById("scroll-progress");
        const header = document.getElementById("site-header");
        const wmBand = document.getElementById("wordmark-band");
        const navLinks = Array.from(document.querySelectorAll("#main-nav a.nav-link[href^='#']"));
        const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);

        let isCollapsed = false;
        let ticking = false;

        const update = () => {
            const y = window.scrollY;
            const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
            if (progress) progress.style.transform = `scaleX(${Math.min(1, Math.max(0, y / maxScroll)).toFixed(4)})`;
            header?.classList.toggle("is-scrolled", y > 16);

            if (wmBand) {
                const top = wmBand.getBoundingClientRect().top;
                const vh = window.innerHeight;
                if (!isCollapsed && top < vh * 0.36) {
                    isCollapsed = true;
                    wmBand.classList.add("is-collapsed");
                } else if (isCollapsed && top > vh * 0.5) {
                    isCollapsed = false;
                    wmBand.classList.remove("is-collapsed");
                }
            }

            const marker = y + 180;
            let activeId = sections[0]?.id ?? "";
            sections.forEach((sec) => { if (sec.offsetTop <= marker) activeId = sec.id; });
            navLinks.forEach((a) => { a.classList.toggle("is-active", a.getAttribute("href") === `#${activeId}`); });

            ticking = false;
        };

        window.addEventListener("scroll", () => {
            if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
        }, { passive: true });
        update();

        document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
            anchor.addEventListener("click", (event) => {
                const href = anchor.getAttribute("href");
                if (!href || href === "#") return;
                const target = document.querySelector(href);
                if (!target) return;
                event.preventDefault();
                if (href === "#top") window.scrollTo({ top: 0, behavior: "smooth" });
                else target.scrollIntoView({ behavior: "smooth", block: "start" });
                history.replaceState(null, "", href);
                closeMobileMenu();
            });
        });

        document.querySelectorAll("[data-inquiry]").forEach((btn) => {
            btn.addEventListener("click", () => {
                openInquiry(btn.getAttribute("data-inquiry") || "Project inquiry");
            });
        });

        document.getElementById("back-to-top")?.addEventListener("click", () => {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });

        const reveals = Array.from(document.querySelectorAll(".reveal"));
        if (REDUCED || !("IntersectionObserver" in window)) {
            reveals.forEach((el) => el.classList.add("is-visible"));
            return;
        }
        const obs = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1, rootMargin: "0px 0px -32px 0px" });
        reveals.forEach((el) => obs.observe(el));
    }

    function closeMobileMenu() {
        const btn = document.getElementById("mobile-menu-btn");
        const drawer = document.getElementById("mobile-drawer");
        if (!btn || !drawer) return;
        btn.setAttribute("aria-expanded", "false");
        drawer.hidden = true;
    }

    function initMobileMenu() {
        const btn = document.getElementById("mobile-menu-btn");
        const drawer = document.getElementById("mobile-drawer");
        if (!btn || !drawer) return;
        btn.addEventListener("click", () => {
            const next = btn.getAttribute("aria-expanded") !== "true";
            btn.setAttribute("aria-expanded", String(next));
            drawer.hidden = !next;
        });
    }

    function initHoverPhysics() {
        if (REDUCED || !window.matchMedia("(pointer: fine)").matches) return;

        const heroVisual = document.getElementById("hero-visual");
        const charStage = document.getElementById("character-stage");
        if (heroVisual && charStage) {
            let rimTargetX = 56;
            let rimTargetY = 40;
            let rimCurX = 56;
            let rimCurY = 40;
            let rimRaf = 0;

            const stepRimLight = () => {
                rimCurX += (rimTargetX - rimCurX) * 0.14;
                rimCurY += (rimTargetY - rimCurY) * 0.14;
                charStage.style.setProperty("--mx", `${rimCurX.toFixed(1)}%`);
                charStage.style.setProperty("--my", `${rimCurY.toFixed(1)}%`);
                if (Math.abs(rimTargetX - rimCurX) > 0.1 || Math.abs(rimTargetY - rimCurY) > 0.1) {
                    rimRaf = window.requestAnimationFrame(stepRimLight);
                } else {
                    rimRaf = 0;
                }
            };

            const triggerWave = () => {
                charStage.classList.remove("is-waving");
                // Restart CSS keyframe cleanly
                void charStage.offsetWidth;
                charStage.classList.add("is-waving");
                if (typeof window.__triggerWaveBurst === "function") {
                    window.__triggerWaveBurst();
                }
            };

            heroVisual.addEventListener("mouseenter", triggerWave);
            charStage.addEventListener("click", triggerWave);

            // Clear class after wave completes so next hover always feels crisp
            charStage.addEventListener("animationend", (event) => {
                if (event.animationName === "handWave") {
                    charStage.classList.remove("is-waving");
                }
            });

            heroVisual.addEventListener("mousemove", (event) => {
                const r = charStage.getBoundingClientRect();
                const nx = (event.clientX - r.left) / Math.max(1, r.width);
                const ny = (event.clientY - r.top) / Math.max(1, r.height);
                const px = Math.max(-0.5, Math.min(0.5, nx - 0.5));
                const py = Math.max(-0.5, Math.min(0.5, ny - 0.5));
                charStage.style.setProperty("--rx", `${(-py * 7.5).toFixed(2)}deg`);
                charStage.style.setProperty("--ry", `${(px * 9).toFixed(2)}deg`);

                rimTargetX = Math.max(8, Math.min(92, nx * 100));
                rimTargetY = Math.max(8, Math.min(92, ny * 100));
                if (!rimRaf) rimRaf = window.requestAnimationFrame(stepRimLight);
            });
            heroVisual.addEventListener("mouseleave", () => {
                charStage.style.setProperty("--rx", "0deg");
                charStage.style.setProperty("--ry", "0deg");
                rimTargetX = 56;
                rimTargetY = 40;
                if (!rimRaf) rimRaf = window.requestAnimationFrame(stepRimLight);
            });
        }

        document.querySelectorAll("[data-tilt]").forEach((el) => {
            el.addEventListener("mousemove", (event) => {
                const r = el.getBoundingClientRect();
                const px = (event.clientX - r.left) / r.width;
                const py = (event.clientY - r.top) / r.height;
                el.style.transform = `perspective(900px) rotateX(${((0.5 - py) * 7).toFixed(2)}deg) rotateY(${((px - 0.5) * 9).toFixed(2)}deg) translateY(-3px)`;
                el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
                el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
            });
            el.addEventListener("mouseleave", () => { el.style.transform = ""; });
        });

        document.querySelectorAll("[data-magnetic]").forEach((btn) => {
            btn.addEventListener("mousemove", (event) => {
                const r = btn.getBoundingClientRect();
                const dx = (event.clientX - (r.left + r.width / 2)) * 0.14;
                const dy = (event.clientY - (r.top + r.height / 2)) * 0.18;
                btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
            });
            btn.addEventListener("mouseleave", () => { btn.style.transform = ""; });
        });

        const floatBox = document.getElementById("table-hover-preview");
        const floatImg = document.getElementById("table-hover-img");
        if (floatBox && floatImg) {
            document.querySelectorAll(".ha-card[data-preview-img]").forEach((card) => {
                card.addEventListener("mouseenter", () => {
                    if (!document.documentElement.classList.contains("is-text")) return;
                    floatImg.src = card.getAttribute("data-preview-img") || "";
                    floatBox.classList.add("is-visible");
                });
                card.addEventListener("mousemove", (event) => {
                    if (!document.documentElement.classList.contains("is-text")) return;
                    const x = Math.min(window.innerWidth - 260, event.clientX + 22);
                    const y = Math.max(16, Math.min(window.innerHeight - 170, event.clientY - 76));
                    floatBox.style.transform = `translate3d(${x}px, ${y}px, 0)`;
                });
                card.addEventListener("mouseleave", () => { floatBox.classList.remove("is-visible"); });
            });
        }
    }

    function initProjectsAndModal() {
        const dataEl = document.getElementById("projects-data");
        const modal = document.getElementById("project-modal");
        const closeBtn = document.getElementById("modal-close");
        const prevBtn = document.getElementById("modal-prev");
        const nextBtn = document.getElementById("modal-next");
        const counterEl = document.getElementById("modal-counter");
        if (!dataEl || !modal) return;

        let projects = [];
        try { projects = JSON.parse(dataEl.textContent || "[]"); } catch { return; }
        if (!projects.length) return;

        let activeIdx = 0;
        let lastTrigger = null;

        const renderProject = (idx) => {
            activeIdx = (idx + projects.length) % projects.length;
            const p = projects[activeIdx];

            const modalImg = document.getElementById("modal-img");
            const modalVideo = document.getElementById("modal-video");

            if (p.modal_video && modalVideo) {
                const videoSrc = `/static/${p.modal_video}`;
                if (modalImg) {
                    modalImg.hidden = true;
                    modalImg.src = "";
                }
                modalVideo.poster = `/static/${p.image}`;
                modalVideo.setAttribute("aria-label", p.image_alt || p.title);
                if (modalVideo.getAttribute("src") !== videoSrc) {
                    modalVideo.setAttribute("src", videoSrc);
                }
                modalVideo.hidden = false;
                modalVideo.currentTime = 0;
                modalVideo.play().catch(() => {});
            } else {
                if (modalVideo) {
                    modalVideo.pause();
                    modalVideo.hidden = true;
                }
                if (modalImg) {
                    modalImg.hidden = false;
                    modalImg.src = `/static/${p.image}`;
                    modalImg.alt = p.image_alt;
                }
            }
            document.getElementById("modal-index").textContent = p.index;
            document.getElementById("modal-label").textContent = p.label;
            document.getElementById("modal-title").textContent = p.title;
            document.getElementById("modal-summary").textContent = p.summary;
            if (counterEl) counterEl.textContent = `${activeIdx + 1} / ${projects.length}`;

            const detailsUl = document.getElementById("modal-details");
            detailsUl.innerHTML = "";
            (p.details || []).forEach((line, i) => {
                const li = document.createElement("li");
                const num = document.createElement("span");
                num.className = "mono muted";
                num.textContent = `0${i + 1}`;
                const txt = document.createElement("span");
                txt.textContent = line;
                li.append(num, txt);
                detailsUl.appendChild(li);
            });

            const stackDiv = document.getElementById("modal-stack");
            stackDiv.innerHTML = "";
            (p.stack || []).forEach((tech) => {
                const span = document.createElement("span");
                span.className = "chip";
                span.textContent = tech;
                stackDiv.appendChild(span);
            });

            const linksDiv = document.getElementById("modal-links");
            linksDiv.innerHTML = "";
            if (p.github_url) {
                const a = document.createElement("a");
                a.className = "btn-orange";
                a.href = p.github_url;
                a.target = "_blank";
                a.rel = "noopener noreferrer";
                a.textContent = "GitHub repository ↗";
                linksDiv.appendChild(a);
            } else {
                const reqBtn = document.createElement("button");
                reqBtn.type = "button";
                reqBtn.className = "btn-orange";
                reqBtn.textContent = "Request demo →";
                reqBtn.addEventListener("click", () => {
                    closeModal();
                    openInquiry(p.inquiry_subject || `Inquiry: ${p.title}`);
                });
                linksDiv.appendChild(reqBtn);
            }

            if (p.live_url) {
                const a = document.createElement("a");
                a.className = "btn-link";
                a.href = p.live_url;
                a.target = "_blank";
                a.rel = "noopener noreferrer";
                a.textContent = "Live website ↗";
                linksDiv.appendChild(a);
            }
        };

        const openModal = (slug, triggerEl = null) => {
            const idx = projects.findIndex((item) => item.slug === slug);
            if (idx < 0) return;
            lastTrigger = triggerEl;
            renderProject(idx);
            modal.hidden = false;
            document.body.style.overflow = "hidden";
            closeBtn?.focus();
        };

        const closeModal = () => {
            const modalVideo = document.getElementById("modal-video");
            if (modalVideo) modalVideo.pause();
            modal.hidden = true;
            document.body.style.overflow = "";
            lastTrigger?.focus();
            lastTrigger = null;
        };

        document.querySelectorAll("[data-project-open]").forEach((trigger) => {
            const slug = trigger.getAttribute("data-project-open");
            if (!slug) return;
            trigger.addEventListener("click", () => openModal(slug, trigger));
            trigger.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openModal(slug, trigger);
                }
            });
        });

        prevBtn?.addEventListener("click", () => renderProject(activeIdx - 1));
        nextBtn?.addEventListener("click", () => renderProject(activeIdx + 1));
        closeBtn?.addEventListener("click", closeModal);
        modal.addEventListener("click", (event) => { if (event.target === modal) closeModal(); });

        document.addEventListener("keydown", (event) => {
            if (modal.hidden) return;
            if (event.key === "Escape") { event.preventDefault(); closeModal(); }
            else if (event.key === "ArrowLeft") { event.preventDefault(); renderProject(activeIdx - 1); }
            else if (event.key === "ArrowRight") { event.preventDefault(); renderProject(activeIdx + 1); }
            else if (event.key === "Tab") {
                const focusables = Array.from(
                    modal.querySelectorAll('button:not([disabled]), a[href], input, textarea, [tabindex]:not([tabindex="-1"])')
                );
                if (!focusables.length) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });
    }

    function initReadouts() {
        const clock = document.getElementById("mumbai-clock");
        if (clock) {
            const fmt = new Intl.DateTimeFormat("en-GB", {
                timeZone: "Asia/Kolkata",
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
            });
            const update = () => { clock.textContent = `Mumbai · ${fmt.format(new Date())} IST`; };
            update();
            window.setInterval(update, 30000);
        }
    }

    function initContact() {
        const form = document.getElementById("contact-form");
        if (!form) return;

        const fields = {
            name: document.getElementById("contact-name"),
            email: document.getElementById("contact-email"),
            subject: document.getElementById("contact-subject"),
            message: document.getElementById("contact-message"),
        };
        const errors = {
            name: document.getElementById("error-name"),
            email: document.getElementById("error-email"),
            subject: document.getElementById("error-subject"),
            message: document.getElementById("error-message"),
        };
        const countEl = document.getElementById("message-count");
        const submitBtn = document.getElementById("contact-submit");
        const btnLabel = submitBtn?.querySelector(".btn-label");
        const feedback = document.getElementById("form-feedback");

        const clearErrors = () => {
            Object.keys(fields).forEach((k) => {
                fields[k]?.classList.remove("is-invalid");
                if (errors[k]) errors[k].textContent = "";
            });
        };

        const setError = (k, msg) => {
            fields[k]?.classList.add("is-invalid");
            if (errors[k]) errors[k].textContent = msg;
        };

        const setFeedback = (kind, msg) => {
            if (!feedback) return;
            feedback.hidden = false;
            feedback.classList.remove("is-success", "is-error");
            feedback.classList.add(kind === "success" ? "is-success" : "is-error");
            feedback.textContent = msg;
        };

        const setLoading = (loading) => {
            if (!submitBtn) return;
            submitBtn.disabled = loading;
            submitBtn.classList.toggle("is-loading", loading);
            if (btnLabel) btnLabel.textContent = loading ? "Sending" : "Send message";
        };

        if (fields.message && countEl) {
            const update = () => { countEl.textContent = `${fields.message.value.length} / 5000`; };
            fields.message.addEventListener("input", update);
            update();
        }

        Object.keys(fields).forEach((k) => {
            fields[k]?.addEventListener("input", () => {
                fields[k].classList.remove("is-invalid");
                if (errors[k]) errors[k].textContent = "";
            });
        });

        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            if (feedback) feedback.hidden = true;
            clearErrors();

            const payload = {
                name: (fields.name?.value ?? "").trim(),
                email: (fields.email?.value ?? "").trim(),
                subject: (fields.subject?.value ?? "").trim(),
                message: (fields.message?.value ?? "").trim(),
                website: (document.getElementById("contact-website")?.value ?? "").trim(),
            };

            let valid = true;
            if (payload.name.length < 2) { setError("name", "Enter at least 2 characters."); valid = false; }
            if (!EMAIL_REGEX.test(payload.email)) { setError("email", "Enter a valid email address."); valid = false; }
            if (payload.subject.length < 3) { setError("subject", "Enter at least 3 characters."); valid = false; }
            if (payload.message.length < 10) { setError("message", "Enter at least 10 characters."); valid = false; }
            if (!valid) return;

            setLoading(true);

            try {
                const res = await fetch("/api/contact", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                const body = await res.json();

                if (res.status === 201) {
                    form.reset();
                    if (countEl) countEl.textContent = "0 / 5000";
                    const note = body.email_sent
                        ? "Thanks for reaching out — I'll get back to you soon."
                        : "Your message was received.";
                    setFeedback("success", note);
                    return;
                }

                if (res.status === 422 && Array.isArray(body.detail)) {
                    body.detail.forEach((issue) => {
                        const field = issue.loc?.[issue.loc.length - 1];
                        if (field && errors[field]) setError(field, issue.msg);
                    });
                    setFeedback("error", "Please fix the highlighted fields and try again.");
                    return;
                }

                if (res.status === 429) {
                    setFeedback("error", body.detail || "Too many messages sent. Please wait a few minutes and try again.");
                    return;
                }

                setFeedback("error", "Something went wrong. Please try again.");
            } catch {
                setFeedback("error", "Network error. Check that the server is running.");
            } finally {
                setLoading(false);
            }
        });
    }

    function initHeroThree() {
        const THREE = window.THREE;
        const canvas = document.getElementById("hero-three-canvas");
        const hero = document.getElementById("top");
        if (!THREE || !canvas || !hero || REDUCED) return;

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
        } catch {
            return;
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
        camera.position.set(0, 1.8, 13.5);

        // Soft circular glow sprite so points render as smooth orbs rather than squares
        const spriteCanvas = document.createElement("canvas");
        spriteCanvas.width = 64;
        spriteCanvas.height = 64;
        const sctx = spriteCanvas.getContext("2d");
        const grad = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, "rgba(255,255,255,1)");
        grad.addColorStop(0.45, "rgba(255,255,255,0.65)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, 64, 64);
        const dotTex = new THREE.CanvasTexture(spriteCanvas);

        // 1. Option 1: Subtle 3D Particle Wave Terrain
        const cols = 38;
        const rows = 22;
        const waveCount = cols * rows;
        const wavePos = new Float32Array(waveCount * 3);
        const waveCol = new Float32Array(waveCount * 3);
        const baseXZ = new Float32Array(waveCount * 2);

        let idx = 0;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const x = (c - (cols - 1) / 2) * 0.62;
                const z = (r - (rows - 1) / 2) * 0.56;
                baseXZ[idx * 2] = x;
                baseXZ[idx * 2 + 1] = z;
                wavePos[idx * 3] = x;
                wavePos[idx * 3 + 1] = -2.7;
                wavePos[idx * 3 + 2] = z;
                idx++;
            }
        }

        const waveGeo = new THREE.BufferGeometry();
        waveGeo.setAttribute("position", new THREE.BufferAttribute(wavePos, 3));
        waveGeo.setAttribute("color", new THREE.BufferAttribute(waveCol, 3));
        const waveMat = new THREE.PointsMaterial({
            size: 0.34,
            map: dotTex,
            vertexColors: true,
            transparent: true,
            opacity: 0.88,
            depthWrite: false,
            blending: THREE.NormalBlending,
        });
        const waveMesh = new THREE.Points(waveGeo, waveMat);
        waveMesh.rotation.x = 0.28;
        scene.add(waveMesh);

        // 2. Option 2: Soft ambient 3D depth motes floating gently in background
        const moteCount = 46;
        const motePos = new Float32Array(moteCount * 3);
        const moteSeed = new Float32Array(moteCount * 3);
        for (let i = 0; i < moteCount; i++) {
            const x = -6.5 + Math.random() * 14.5;
            const y = -3.4 + Math.random() * 6.8;
            const z = -3.0 + Math.random() * 5.5;
            motePos[i * 3] = x;
            motePos[i * 3 + 1] = y;
            motePos[i * 3 + 2] = z;
            moteSeed[i * 3] = x;
            moteSeed[i * 3 + 1] = y;
            moteSeed[i * 3 + 2] = Math.random() * Math.PI * 2;
        }
        const moteGeo = new THREE.BufferGeometry();
        moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
        const moteMat = new THREE.PointsMaterial({
            size: 0.3,
            map: dotTex,
            color: new THREE.Color("#d95a2b"),
            transparent: true,
            opacity: 0.52,
            depthWrite: false,
            blending: THREE.NormalBlending,
        });
        const moteMesh = new THREE.Points(moteGeo, moteMat);
        scene.add(moteMesh);

        let baseColor = new THREE.Color("#6e655c");
        let accentColor = new THREE.Color("#d95a2b");
        const tmpColor = new THREE.Color();

        const syncThemeColors = () => {
            const root = document.documentElement;
            const isDark = root.classList.contains("is-dark");
            const isMono = root.classList.contains("is-mono");
            if (isMono) {
                baseColor.set(isDark ? "#9aa3b8" : "#5c5751");
                accentColor.set(isDark ? "#ffffff" : "#181818");
                waveMat.opacity = isDark ? 0.56 : 0.48;
                moteMat.opacity = isDark ? 0.46 : 0.36;
            } else if (isDark) {
                baseColor.set("#6b7db3");
                accentColor.set("#ff7a45");
                waveMat.opacity = 0.68;
                moteMat.opacity = 0.54;
            } else {
                baseColor.set("#8a7e72");
                accentColor.set("#d95a2b");
                waveMat.opacity = 0.54;
                moteMat.opacity = 0.42;
            }
            moteMat.color.copy(accentColor);
        };
        syncThemeColors();

        const themeObs = new MutationObserver(syncThemeColors);
        themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

        const resize = () => {
            const w = hero.clientWidth || window.innerWidth;
            const h = hero.clientHeight || window.innerHeight;
            camera.aspect = w / Math.max(1, h);
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
        };
        resize();
        window.addEventListener("resize", resize, { passive: true });

        let targetX = 0;
        let targetY = 0;
        let curX = 0;
        let curY = 0;
        window.addEventListener("mousemove", (e) => {
            targetX = (e.clientX / window.innerWidth - 0.5) * 2;
            targetY = (e.clientY / window.innerHeight - 0.5) * 2;
        }, { passive: true });

        let isVisible = true;
        if ("IntersectionObserver" in window) {
            const visObs = new IntersectionObserver((entries) => {
                isVisible = entries[0]?.isIntersecting ?? true;
            }, { threshold: 0.01 });
            visObs.observe(hero);
        }

        const clock = new THREE.Clock();
        const renderLoop = () => {
            window.requestAnimationFrame(renderLoop);
            if (!isVisible || document.documentElement.classList.contains("is-text")) return;

            const t = clock.getElapsedTime();
            curX += (targetX - curX) * 0.045;
            curY += (targetY - curY) * 0.045;

            const scrollFactor = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
            camera.position.x = curX * 0.65;
            camera.position.y = 1.8 - curY * 0.35 - scrollFactor * 1.1;
            camera.position.z = 13.5 - scrollFactor * 1.6;
            camera.lookAt(0, -0.4, 0);

            const posArr = waveGeo.attributes.position.array;
            const colArr = waveGeo.attributes.color.array;
            for (let i = 0; i < waveCount; i++) {
                const x = baseXZ[i * 2];
                const z = baseXZ[i * 2 + 1];
                const wave = Math.sin(x * 0.42 + t * 0.95) * 0.52 + Math.cos(z * 0.52 + t * 0.72) * 0.42;
                posArr[i * 3 + 1] = -1.75 + wave;

                const mix = Math.min(1, Math.max(0, (wave + 0.94) / 1.88));
                tmpColor.copy(baseColor).lerp(accentColor, mix * mix * 0.95);
                colArr[i * 3] = tmpColor.r;
                colArr[i * 3 + 1] = tmpColor.g;
                colArr[i * 3 + 2] = tmpColor.b;
            }
            waveGeo.attributes.position.needsUpdate = true;
            waveGeo.attributes.color.needsUpdate = true;

            const mArr = moteGeo.attributes.position.array;
            for (let i = 0; i < moteCount; i++) {
                const sx = moteSeed[i * 3];
                const sy = moteSeed[i * 3 + 1];
                const phase = moteSeed[i * 3 + 2];
                mArr[i * 3] = sx + Math.sin(t * 0.45 + phase) * 0.28 + curX * 0.22;
                mArr[i * 3 + 1] = sy + Math.cos(t * 0.55 + phase * 1.3) * 0.34 - curY * 0.18;
            }
            moteGeo.attributes.position.needsUpdate = true;

            renderer.render(scene, camera);
        };
        renderLoop();
    }

    function initCharacterThree() {
        const THREE = window.THREE;
        const backCanvas = document.getElementById("char-orbit-back");
        const frontCanvas = document.getElementById("char-orbit-front");
        const visual = document.getElementById("hero-visual");
        if (!THREE || !backCanvas || !frontCanvas || !visual || REDUCED) return;

        const backCtx = backCanvas.getContext("2d");
        const frontCtx = frontCanvas.getContext("2d");
        if (!backCtx || !frontCtx) return;

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
        } catch {
            return;
        }
        renderer.setClearColor(0x000000, 0);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
        camera.position.set(0, 0.25, 11.4);
        camera.lookAt(0, 0, 0);

        // Two-pass z=0 clipping planes: back half goes behind character, front half glides across the front
        const planeBack = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
        const planeFront = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

        // Glow sprite texture for nodes and hand-wave sparkle burst
        const spriteCanvas = document.createElement("canvas");
        spriteCanvas.width = 64;
        spriteCanvas.height = 64;
        const sctx = spriteCanvas.getContext("2d");
        const grad = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, "rgba(255,255,255,1)");
        grad.addColorStop(0.35, "rgba(255,255,255,0.75)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, 64, 64);
        const glowTex = new THREE.CanvasTexture(spriteCanvas);

        // Orbit system anchored around the character center
        const orbitRoot = new THREE.Group();
        scene.add(orbitRoot);

        // Ring 1: Primary sleek Saturn-style terracotta ring
        const ring1Group = new THREE.Group();
        ring1Group.rotation.set(1.22, -0.26, 0.18);
        orbitRoot.add(ring1Group);

        const ring1Geo = new THREE.TorusGeometry(3.45, 0.028, 16, 140);
        const ring1Mat = new THREE.MeshBasicMaterial({
            color: new THREE.Color("#d95a2b"),
            transparent: true,
            opacity: 0.72,
        });
        ring1Group.add(new THREE.Mesh(ring1Geo, ring1Mat));

        // Orbiting glowing nodes mounted on Ring 1
        const nodeMatPrimary = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff7a45") });
        const nodeMatSecondary = new THREE.MeshBasicMaterial({ color: new THREE.Color("#f5e6d3") });
        const ring1Nodes = [];
        for (let i = 0; i < 3; i++) {
            const holder = new THREE.Group();
            const isDiamond = i === 1;
            const geo = isDiamond
                ? new THREE.OctahedronGeometry(0.14, 0)
                : new THREE.SphereGeometry(0.1, 16, 16);
            const mesh = new THREE.Mesh(geo, i === 2 ? nodeMatSecondary : nodeMatPrimary);
            const halo = new THREE.Sprite(new THREE.SpriteMaterial({
                map: glowTex,
                color: i === 2 ? new THREE.Color("#f5e6d3") : new THREE.Color("#ff7a45"),
                transparent: true,
                opacity: 0.7,
                depthWrite: false,
            }));
            halo.scale.set(0.72, 0.72, 1);
            holder.add(mesh, halo);
            ring1Group.add(holder);
            ring1Nodes.push({ holder, mesh, halo, angle: (i * Math.PI * 2) / 3 + 0.4, speed: 0.36 });
        }

        // Ring 2: Counter-tilted dotted orbit ellipse
        const ring2Group = new THREE.Group();
        ring2Group.rotation.set(1.44, 0.46, -0.22);
        orbitRoot.add(ring2Group);

        const dotCount = 86;
        const dotPos = new Float32Array(dotCount * 3);
        for (let i = 0; i < dotCount; i++) {
            const a = (i / dotCount) * Math.PI * 2;
            dotPos[i * 3] = Math.cos(a) * 4.02;
            dotPos[i * 3 + 1] = Math.sin(a) * 4.02;
            dotPos[i * 3 + 2] = 0;
        }
        const ring2Geo = new THREE.BufferGeometry();
        ring2Geo.setAttribute("position", new THREE.BufferAttribute(dotPos, 3));
        const ring2Mat = new THREE.PointsMaterial({
            size: 0.14,
            map: glowTex,
            color: new THREE.Color("#7a6e63"),
            transparent: true,
            opacity: 0.7,
            depthWrite: false,
        });
        ring2Group.add(new THREE.Points(ring2Geo, ring2Mat));

        const ring2Nodes = [];
        for (let i = 0; i < 2; i++) {
            const holder = new THREE.Group();
            const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), nodeMatPrimary);
            const halo = new THREE.Sprite(new THREE.SpriteMaterial({
                map: glowTex,
                color: new THREE.Color("#ff7a45"),
                transparent: true,
                opacity: 0.62,
                depthWrite: false,
            }));
            halo.scale.set(0.58, 0.58, 1);
            holder.add(mesh, halo);
            ring2Group.add(holder);
            ring2Nodes.push({ holder, mesh, halo, angle: i * Math.PI + 1.1, speed: -0.28 });
        }

        // Ring 3: Delicate inner hairline arc for added depth
        const ring3Group = new THREE.Group();
        ring3Group.rotation.set(1.08, 0.22, 0.35);
        orbitRoot.add(ring3Group);
        const ring3Mat = new THREE.MeshBasicMaterial({
            color: new THREE.Color("#8a7e72"),
            transparent: true,
            opacity: 0.32,
        });
        ring3Group.add(new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.013, 12, 110), ring3Mat));

        // Feature #3: Waving-hand 3D ripple rings & sparkle burst group (always rendered in front pass!)
        const burstGroup = new THREE.Group();
        scene.add(burstGroup);
        const activeRipples = [];
        const activeSparks = [];

        const spawnWaveBurst = () => {
            if (document.documentElement.classList.contains("is-text")) return;
            const isDark = document.documentElement.classList.contains("is-dark");
            const isMono = document.documentElement.classList.contains("is-mono");
            const originX = isDark ? 2.08 : 2.12;
            const originY = isDark ? 0.92 : 0.68;
            const originZ = 1.1;

            const ringColor = isMono ? (isDark ? "#ffffff" : "#1f1f1f") : (isDark ? "#ff7a45" : "#d95a2b");
            const sparkColor = isMono ? (isDark ? "#d8dee9" : "#404040") : (isDark ? "#ffd0a6" : "#ff824f");

            // 2 staggered expanding 3D shockwave rings
            for (let r = 0; r < 2; r++) {
                const mat = new THREE.MeshBasicMaterial({
                    color: new THREE.Color(ringColor),
                    transparent: true,
                    opacity: 0,
                    side: THREE.DoubleSide,
                    depthWrite: false,
                });
                const mesh = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.25, 48), mat);
                mesh.position.set(originX, originY, originZ);
                mesh.rotation.set(0.12, -0.18, 0);
                burstGroup.add(mesh);
                activeRipples.push({
                    mesh,
                    mat,
                    age: -r * 0.18,
                    life: 1.05,
                });
            }

            // 22 radial 3D glowing sparkles bursting from the waving palm
            for (let i = 0; i < 22; i++) {
                const angle = (i / 22) * Math.PI * 2 + (Math.random() - 0.5) * 0.26;
                const speed = 1.2 + Math.random() * 1.9;
                const mat = new THREE.SpriteMaterial({
                    map: glowTex,
                    color: new THREE.Color(i % 3 === 0 ? ringColor : sparkColor),
                    transparent: true,
                    opacity: 0,
                    depthWrite: false,
                });
                const sp = new THREE.Sprite(mat);
                sp.position.set(originX, originY, originZ + (Math.random() - 0.5) * 0.4);
                const s = 0.2 + Math.random() * 0.24;
                sp.scale.set(s, s, 1);
                burstGroup.add(sp);
                activeSparks.push({
                    sp,
                    mat,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed + 0.55,
                    vz: (Math.random() - 0.3) * 0.8,
                    age: 0,
                    life: 0.9 + Math.random() * 0.55,
                });
            }
        };
        window.__triggerWaveBurst = spawnWaveBurst;

        const syncColors = () => {
            const root = document.documentElement;
            const isDark = root.classList.contains("is-dark");
            const isMono = root.classList.contains("is-mono");
            if (isMono) {
                const fg = isDark ? "#e2e6ee" : "#222222";
                const mid = isDark ? "#8891a4" : "#6c6761";
                ring1Mat.color.set(fg);
                ring1Mat.opacity = isDark ? 0.58 : 0.44;
                ring2Mat.color.set(mid);
                ring2Mat.opacity = isDark ? 0.55 : 0.42;
                ring3Mat.color.set(mid);
                ring3Mat.opacity = isDark ? 0.32 : 0.22;
                nodeMatPrimary.color.set(fg);
                nodeMatSecondary.color.set(mid);
            } else if (isDark) {
                ring1Mat.color.set("#ff7a45");
                ring1Mat.opacity = 0.78;
                ring2Mat.color.set("#8da0d4");
                ring2Mat.opacity = 0.72;
                ring3Mat.color.set("#6e80b8");
                ring3Mat.opacity = 0.36;
                nodeMatPrimary.color.set("#ff9b6a");
                nodeMatSecondary.color.set("#a9c4ff");
            } else {
                ring1Mat.color.set("#d95a2b");
                ring1Mat.opacity = 0.64;
                ring2Mat.color.set("#7a6e63");
                ring2Mat.opacity = 0.58;
                ring3Mat.color.set("#a89a8c");
                ring3Mat.opacity = 0.3;
                nodeMatPrimary.color.set("#d95a2b");
                nodeMatSecondary.color.set("#36415c");
            }
            ring1Nodes.forEach((n, i) => { n.halo.material.color.copy(i === 2 ? nodeMatSecondary.color : nodeMatPrimary.color); });
            ring2Nodes.forEach((n) => { n.halo.material.color.copy(nodeMatPrimary.color); });
        };
        syncColors();
        new MutationObserver(syncColors).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

        let canvasSize = 560;
        const resize = () => {
            const box = frontCanvas.getBoundingClientRect();
            const size = Math.max(260, Math.round(box.width || visual.clientWidth || 560));
            canvasSize = size;
            const px = Math.round(size * dpr);
            renderer.setPixelRatio(dpr);
            renderer.setSize(size, size, false);
            backCanvas.width = px;
            backCanvas.height = px;
            frontCanvas.width = px;
            frontCanvas.height = px;
        };
        resize();
        window.addEventListener("resize", resize, { passive: true });

        let targetX = 0;
        let targetY = 0;
        let curX = 0;
        let curY = 0;
        window.addEventListener("mousemove", (e) => {
            targetX = (e.clientX / window.innerWidth - 0.5) * 2;
            targetY = (e.clientY / window.innerHeight - 0.5) * 2;
        }, { passive: true });

        let isVisible = true;
        if ("IntersectionObserver" in window) {
            new IntersectionObserver((entries) => {
                isVisible = entries[0]?.isIntersecting ?? true;
            }, { threshold: 0.01 }).observe(visual);
        }

        // Launch one gentle burst right after entrance so visitors immediately notice the effect
        window.setTimeout(spawnWaveBurst, 760);

        const clock = new THREE.Clock();
        let lastTime = 0;

        const renderOrbit = () => {
            window.requestAnimationFrame(renderOrbit);
            const t = clock.getElapsedTime();
            const dt = Math.min(0.05, Math.max(0.001, t - lastTime));
            lastTime = t;

            if (!isVisible || document.documentElement.classList.contains("is-text")) return;

            curX += (targetX - curX) * 0.06;
            curY += (targetY - curY) * 0.06;
            const scrollFactor = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));

            orbitRoot.rotation.y = curX * 0.28 + scrollFactor * 0.55;
            orbitRoot.rotation.x = curY * 0.16 + Math.sin(t * 0.45) * 0.05;
            orbitRoot.position.y = Math.sin(t * 0.9) * 0.1;

            ring1Group.rotation.z = 0.18 + t * 0.09;
            ring2Group.rotation.z = -0.22 - t * 0.06;
            ring3Group.rotation.z = 0.35 + t * 0.05;

            ring1Nodes.forEach((n) => {
                n.angle += dt * n.speed;
                n.holder.position.set(Math.cos(n.angle) * 3.45, Math.sin(n.angle) * 3.45, 0);
                n.mesh.rotation.x += dt * 1.4;
                n.mesh.rotation.y += dt * 1.8;
            });
            ring2Nodes.forEach((n) => {
                n.angle += dt * n.speed;
                n.holder.position.set(Math.cos(n.angle) * 4.02, Math.sin(n.angle) * 4.02, 0);
                n.mesh.rotation.x -= dt * 1.2;
                n.mesh.rotation.y += dt * 1.5;
            });

            // Update hand-wave ripples
            for (let i = activeRipples.length - 1; i >= 0; i--) {
                const rp = activeRipples[i];
                rp.age += dt;
                if (rp.age < 0) {
                    rp.mat.opacity = 0;
                    continue;
                }
                const p = rp.age / rp.life;
                if (p >= 1) {
                    burstGroup.remove(rp.mesh);
                    rp.mesh.geometry.dispose();
                    rp.mat.dispose();
                    activeRipples.splice(i, 1);
                    continue;
                }
                const easeOut = 1 - Math.pow(1 - p, 3);
                const scale = 0.55 + easeOut * 4.4;
                rp.mesh.scale.set(scale, scale, 1);
                rp.mat.opacity = (1 - p) * 0.85;
            }

            // Update hand-wave sparkles
            for (let i = activeSparks.length - 1; i >= 0; i--) {
                const sk = activeSparks[i];
                sk.age += dt;
                const p = sk.age / sk.life;
                if (p >= 1) {
                    burstGroup.remove(sk.sp);
                    sk.mat.dispose();
                    activeSparks.splice(i, 1);
                    continue;
                }
                sk.sp.position.x += sk.vx * dt;
                sk.sp.position.y += sk.vy * dt;
                sk.sp.position.z += sk.vz * dt;
                sk.vx *= 0.96;
                sk.vy *= 0.96;
                sk.vy += 0.12 * dt;
                sk.mat.opacity = Math.sin(p * Math.PI) * 0.95;
            }

            const wPx = backCanvas.width;
            const hPx = backCanvas.height;

            // Pass 1: Back half (z <= 0) rendered behind the character
            burstGroup.visible = false;
            renderer.clippingPlanes = [planeBack];
            renderer.render(scene, camera);
            backCtx.clearRect(0, 0, wPx, hPx);
            backCtx.drawImage(renderer.domElement, 0, 0, wPx, hPx);

            // Pass 2: Front half (z > 0) + wave burst rendered in front of the character
            renderer.clippingPlanes = [planeFront];
            renderer.render(scene, camera);
            // Draw burst unclipped so ripples & sparks always stay crisp over the hand
            renderer.clippingPlanes = [];
            orbitRoot.visible = false;
            burstGroup.visible = true;
            renderer.autoClear = false;
            renderer.render(scene, camera);
            renderer.autoClear = true;
            orbitRoot.visible = true;

            frontCtx.clearRect(0, 0, wPx, hPx);
            frontCtx.drawImage(renderer.domElement, 0, 0, wPx, hPx);
        };
        renderOrbit();
    }

    function initSkillsThree() {
        const THREE = window.THREE;
        const canvas = document.getElementById("skills-three-canvas");
        const stage = document.getElementById("skills-stage");
        const dataEl = document.getElementById("skills-data");
        const activeLabel = document.getElementById("skills-active-label");
        const totalCountEl = document.getElementById("skills-total-count");
        const showAllBtn = document.getElementById("skills-show-all");
        const rows = Array.from(document.querySelectorAll(".skill-row[data-skill-cat]"));
        if (!dataEl) return;

        let categories = [];
        try { categories = JSON.parse(dataEl.textContent || "[]"); } catch { return; }
        if (!categories.length) return;

        const totalTech = categories.reduce((sum, c) => sum + (c.technologies?.length || 0), 0);
        if (totalCountEl) totalCountEl.textContent = `${totalTech}`;

        if (!THREE || !canvas || !stage || REDUCED) return;

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
        } catch {
            return;
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(0x000000, 0);

        const scene = new THREE.Scene();
        const fov = 42;
        const halfTan = Math.tan((fov * Math.PI) / 360);
        const camera = new THREE.PerspectiveCamera(fov, 1.32, 0.1, 60);
        camera.position.set(0, 0, 11.4);

        const sphereRoot = new THREE.Group();
        scene.add(sphereRoot);

        // Subtle inner latitude/longitude wireframe shell for calm spatial structure
        const cageGeo = new THREE.IcosahedronGeometry(2.55, 2);
        const cageMat = new THREE.MeshBasicMaterial({
            color: new THREE.Color("#8a7e72"),
            wireframe: true,
            transparent: true,
            opacity: 0.08,
        });
        sphereRoot.add(new THREE.Mesh(cageGeo, cageMat));

        // Inner sleek equatorial orbit hairline
        const eqMat = new THREE.MeshBasicMaterial({
            color: new THREE.Color("#d95a2b"),
            transparent: true,
            opacity: 0.24,
        });
        const eqRing = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.011, 10, 128), eqMat);
        eqRing.rotation.x = Math.PI / 2 - 0.22;
        sphereRoot.add(eqRing);

        // Helper to draw crisp HiDPI pill label sprites so text stays legible over wires/dots
        const makeLabelTexture = (text, colorHex, pillBg, pillBorder) => {
            const c = document.createElement("canvas");
            const ctx = c.getContext("2d");
            const font = "600 28px 'IBM Plex Mono', monospace";
            ctx.font = font;
            const tw = Math.ceil(ctx.measureText(text).width);
            const padX = 20;
            const padY = 10;
            c.width = tw + padX * 2;
            c.height = 30 + padY * 2;

            // Rounded pill backdrop
            const r = c.height / 2;
            ctx.beginPath();
            ctx.moveTo(r, 2);
            ctx.lineTo(c.width - r, 2);
            ctx.arcTo(c.width - 2, 2, c.width - 2, r, r - 2);
            ctx.arcTo(c.width - 2, c.height - 2, c.width - r, c.height - 2, r - 2);
            ctx.lineTo(r, c.height - 2);
            ctx.arcTo(2, c.height - 2, 2, r, r - 2);
            ctx.arcTo(2, 2, r, 2, r - 2);
            ctx.closePath();

            if (pillBg) {
                ctx.fillStyle = pillBg;
                ctx.fill();
            }
            if (pillBorder) {
                ctx.lineWidth = 2;
                ctx.strokeStyle = pillBorder;
                ctx.stroke();
            }

            ctx.font = font;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = colorHex;
            ctx.fillText(text, c.width / 2, c.height / 2 + 1);

            const tex = new THREE.CanvasTexture(c);
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            return { tex, aspect: c.width / c.height };
        };

        // Distribute categories around well-separated anchors on the sphere so clusters read cleanly
        const catAnchors = [
            new THREE.Vector3(0.0, 0.55, 0.85),   // 01 Frontend (front-top)
            new THREE.Vector3(0.85, 0.15, 0.35),  // 02 Backend (right)
            new THREE.Vector3(-0.85, 0.1, 0.3),   // 03 Databases (left)
            new THREE.Vector3(0.25, -0.7, -0.6),  // 04 Tools & DevOps (back-bottom)
            new THREE.Vector3(-0.4, 0.35, -0.82), // 05 AI & integrations (back-top)
        ];

        const radius = 3.05;
        const nodes = [];
        const lineData = []; // { lines, lineMat, catIdx }
        const catCenters = [];
        const catCenterWorld = [];

        const nodeGeo = new THREE.SphereGeometry(0.075, 16, 16);

        categories.forEach((cat, catIdx) => {
            const anchor = (catAnchors[catIdx % catAnchors.length]).clone().normalize();
            // Build local tangent basis around each category anchor
            const upRef = Math.abs(anchor.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
            const tangentU = new THREE.Vector3().crossVectors(upRef, anchor).normalize();
            const tangentV = new THREE.Vector3().crossVectors(anchor, tangentU).normalize();

            const techs = cat.technologies || [];
            const clusterPositions = [];
            const centerAcc = new THREE.Vector3();

            // Uniform ring radius scaled by cluster size so adjacent labels stay well separated
            const spread = techs.length <= 1 ? 0 : Math.min(0.60, 0.44 + techs.length * 0.022);

            techs.forEach((label, tIdx) => {
                // Start at top (Math.PI / 2) so labels fan symmetrically around the polygon
                const angle = Math.PI / 2 - (tIdx / Math.max(1, techs.length)) * Math.PI * 2;
                const pos = anchor.clone()
                    .addScaledVector(tangentU, Math.cos(angle) * spread)
                    .addScaledVector(tangentV, Math.sin(angle) * spread)
                    .normalize()
                    .multiplyScalar(radius);

                clusterPositions.push(pos);
                centerAcc.add(pos);

                const dotMat = new THREE.MeshBasicMaterial({
                    color: new THREE.Color("#d95a2b"),
                    transparent: true,
                    opacity: 0.9,
                });
                const dot = new THREE.Mesh(nodeGeo, dotMat);
                dot.position.copy(pos);
                sphereRoot.add(dot);

                const spriteInfo = makeLabelTexture(label, "#1f2430", "rgba(247, 239, 228, 0.88)", null);
                const spriteMat = new THREE.SpriteMaterial({
                    map: spriteInfo.tex,
                    transparent: true,
                    opacity: 0.95,
                    depthWrite: false,
                });
                // Add sprite directly to scene so its label offsets strictly in screen space (never behind/on its dot)
                const sprite = new THREE.Sprite(spriteMat);
                scene.add(sprite);

                nodes.push({
                    label,
                    catIdx,
                    dot,
                    dotMat,
                    sprite,
                    spriteMat,
                    spriteInfo,
                    aspect: spriteInfo.aspect,
                    worldPos: new THREE.Vector3(),
                });
            });

            if (clusterPositions.length > 0) {
                catCenters.push(centerAcc.divideScalar(clusterPositions.length).normalize());
            } else {
                catCenters.push(anchor);
            }
            catCenterWorld.push(new THREE.Vector3());

            // Connect each node inside the same category cluster as a clean constellation loop
            if (clusterPositions.length > 1) {
                const segVerts = [];
                for (let i = 0; i < clusterPositions.length; i++) {
                    const a = clusterPositions[i];
                    const b = clusterPositions[(i + 1) % clusterPositions.length];
                    segVerts.push(a.x, a.y, a.z, b.x, b.y, b.z);
                }
                const lineGeo = new THREE.BufferGeometry();
                lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(segVerts, 3));
                const lineMat = new THREE.LineBasicMaterial({
                    color: new THREE.Color("#d95a2b"),
                    transparent: true,
                    opacity: 0.25,
                });
                const lines = new THREE.LineSegments(lineGeo, lineMat);
                sphereRoot.add(lines);
                lineData.push({ lines, lineMat, catIdx });
            }
        });

        let baseHex = "#1f2430";
        let accentHex = "#d95a2b";
        let mutedHex = "#8a7e72";

        const rebuildLabelColors = () => {
            const root = document.documentElement;
            const isDark = root.classList.contains("is-dark");
            const isMono = root.classList.contains("is-mono");
            let pillBgActive;
            let pillBgIdle;
            let pillBorderActive;

            if (isMono) {
                baseHex = isDark ? "#e6e9ef" : "#1f1f1f";
                accentHex = isDark ? "#ffffff" : "#111111";
                mutedHex = isDark ? "#6b7385" : "#8c8781";
                pillBgActive = isDark ? "rgba(19, 22, 32, 0.94)" : "rgba(247, 239, 228, 0.94)";
                pillBgIdle = isDark ? "rgba(19, 22, 32, 0.72)" : "rgba(247, 239, 228, 0.72)";
                pillBorderActive = isDark ? "rgba(255, 255, 255, 0.36)" : "rgba(17, 17, 17, 0.26)";
            } else if (isDark) {
                baseHex = "#d8e0f2";
                accentHex = "#ff7a45";
                mutedHex = "#5d6a8c";
                pillBgActive = "rgba(19, 22, 32, 0.94)";
                pillBgIdle = "rgba(19, 22, 32, 0.72)";
                pillBorderActive = "rgba(240, 128, 70, 0.48)";
            } else {
                baseHex = "#1f2430";
                accentHex = "#c24912";
                mutedHex = "#8a7e72";
                pillBgActive = "rgba(255, 252, 247, 0.96)";
                pillBgIdle = "rgba(247, 239, 228, 0.76)";
                pillBorderActive = "rgba(194, 73, 18, 0.38)";
            }
            cageMat.color.set(mutedHex);
            cageMat.opacity = isDark ? 0.1 : 0.08;
            eqMat.color.set(accentHex);

            nodes.forEach((n) => {
                const isSelected = activeCat === n.catIdx;
                const prevTex = n.spriteInfo.tex;
                const nextInfo = makeLabelTexture(
                    n.label,
                    isSelected ? accentHex : baseHex,
                    isSelected ? pillBgActive : pillBgIdle,
                    isSelected ? pillBorderActive : null
                );
                n.spriteInfo = nextInfo;
                n.aspect = nextInfo.aspect;
                n.spriteMat.map = nextInfo.tex;
                n.spriteMat.needsUpdate = true;
                prevTex.dispose();
                n.dotMat.color.set(activeCat === -1 || isSelected ? accentHex : mutedHex);
            });
            lineData.forEach((ld) => {
                ld.lineMat.color.set(activeCat === ld.catIdx ? accentHex : mutedHex);
            });
        };

        let activeCat = -1;
        let targetRotX = 0.18;
        let targetRotY = -0.25;
        let isDragging = false;
        let lastPx = 0;
        let lastPy = 0;
        let velX = 0;
        let velY = 0;

        const setActiveCategory = (catIdx) => {
            activeCat = catIdx;
            rows.forEach((r) => {
                const match = Number(r.getAttribute("data-skill-cat")) === catIdx;
                r.classList.toggle("is-active", match);
                r.setAttribute("aria-selected", String(match));
            });
            if (showAllBtn) showAllBtn.setAttribute("aria-pressed", String(catIdx === -1));

            if (activeLabel) {
                if (catIdx === -1) {
                    activeLabel.textContent = `All ${categories.length} clusters · Drag to rotate`;
                } else {
                    const c = categories[catIdx];
                    activeLabel.textContent = `${c.index} · ${c.title} (${c.technologies.length})`;
                }
            }

            if (catIdx >= 0 && catCenters[catIdx]) {
                // Rotate sphere so the selected category's center points smoothly toward +Z camera
                const dir = catCenters[catIdx];
                targetRotY = Math.atan2(-dir.x, dir.z);
                targetRotX = Math.asin(Math.max(-0.92, Math.min(0.92, dir.y)));
            }
            rebuildLabelColors();
        };

        rows.forEach((row) => {
            const idx = Number(row.getAttribute("data-skill-cat"));
            row.addEventListener("mouseenter", () => setActiveCategory(idx));
            row.addEventListener("focus", () => setActiveCategory(idx));
            row.addEventListener("click", () => {
                setActiveCategory(activeCat === idx ? -1 : idx);
            });
        });

        showAllBtn?.addEventListener("click", () => setActiveCategory(-1));

        // Free drag-to-rotate with pointer inertia
        canvas.addEventListener("pointerdown", (e) => {
            isDragging = true;
            lastPx = e.clientX;
            lastPy = e.clientY;
            velX = 0;
            velY = 0;
            canvas.setPointerCapture(e.pointerId);
        });
        canvas.addEventListener("pointermove", (e) => {
            if (!isDragging) return;
            const dx = e.clientX - lastPx;
            const dy = e.clientY - lastPy;
            lastPx = e.clientX;
            lastPy = e.clientY;
            velY = dx * 0.008;
            velX = dy * 0.008;
            targetRotY += velY;
            targetRotX = Math.max(-1.15, Math.min(1.15, targetRotX + velX));
        });
        const endDrag = () => { isDragging = false; };
        canvas.addEventListener("pointerup", endDrag);
        canvas.addEventListener("pointercancel", endDrag);
        canvas.addEventListener("pointerleave", endDrag);

        rebuildLabelColors();
        new MutationObserver(rebuildLabelColors).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

        const resize = () => {
            const w = Math.max(260, Math.round(canvas.clientWidth || 600));
            const h = Math.max(220, Math.round(canvas.clientHeight || Math.round(w / 1.32)));
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
        };
        resize();
        window.addEventListener("resize", resize, { passive: true });

        let isVisible = true;
        if ("IntersectionObserver" in window) {
            new IntersectionObserver((entries) => {
                isVisible = entries[0]?.isIntersecting ?? true;
            }, { threshold: 0.01 }).observe(stage);
        }

        const renderSkills = () => {
            window.requestAnimationFrame(renderSkills);
            if (!isVisible || document.documentElement.classList.contains("is-text")) return;

            if (!isDragging) {
                if (activeCat === -1) {
                    targetRotY += 0.0028 + velY;
                    targetRotX = Math.max(-1.15, Math.min(1.15, targetRotX + velX));
                }
                velX *= 0.92;
                velY *= 0.92;
            }

            // Smooth shortest-angle angular easing
            let dy = targetRotY - sphereRoot.rotation.y;
            dy = Math.atan2(Math.sin(dy), Math.cos(dy));
            sphereRoot.rotation.y += dy * 0.085;
            sphereRoot.rotation.x += (targetRotX - sphereRoot.rotation.x) * 0.085;
            sphereRoot.updateMatrixWorld();

            // Compute each cluster's current world-space center so labels radiate cleanly outward
            catCenters.forEach((c, idx) => {
                catCenterWorld[idx].copy(c).multiplyScalar(radius).applyMatrix4(sphereRoot.matrixWorld);
            });

            // Depth-fade, scale & position each technology label strictly outside its dot in screen space
            nodes.forEach((n) => {
                n.dot.getWorldPosition(n.worldPos);
                const depth = (n.worldPos.z + radius) / (radius * 2); // 0 (back) .. 1 (front)
                const isSelected = activeCat === n.catIdx;
                const dimmed = activeCat !== -1 && !isSelected;

                const baseAlpha = 0.24 + depth * 0.76;
                const finalAlpha = dimmed ? baseAlpha * 0.22 : isSelected ? 1 : baseAlpha;
                const s = (isSelected ? 0.39 : 0.31) * (0.84 + depth * 0.20);

                const ds = isSelected ? 1.32 : 0.78 + depth * 0.42;
                n.dot.scale.set(ds, ds, ds);
                n.dot.renderOrder = isSelected ? 20 : dimmed ? 2 : 6 + Math.round(depth * 6);
                n.dotMat.opacity = dimmed ? 0.16 : isSelected ? 1 : 0.38 + depth * 0.62;

                // Outward vector from cluster center (when focused) or sphere center (when idle)
                const origin = isSelected ? catCenterWorld[n.catIdx] : null;
                const dx = origin ? n.worldPos.x - origin.x : n.worldPos.x;
                const dy = origin ? n.worldPos.y - origin.y : n.worldPos.y;
                const len = Math.hypot(dx, dy);
                const ux = len > 0.14 ? dx / len : 0;
                const uy = len > 0.14 ? dy / len : 1;

                // Outward pivot ramp so diagonal labels stay completely outside their dot
                const cx = Math.max(0, Math.min(1, 0.5 - ux * 1.1));
                const cy = Math.max(0, Math.min(1, 0.5 - uy * 1.1));
                n.sprite.center.set(cx, cy);

                const gap = isSelected ? 0.21 : 0.16;
                let sx = n.worldPos.x + ux * gap;
                let sy = n.worldPos.y + uy * gap;
                const sz = n.worldPos.z + (isSelected ? 0.18 : 0.06);

                // Clamp softly inside the visible frustum (respecting wider aspect) so long labels never clip
                const distZ = Math.max(2, camera.position.z - sz);
                const maxHalfY = distZ * halfTan - 0.10;
                const maxHalfX = distZ * halfTan * camera.aspect - 0.10;
                const w = s * n.aspect;
                const leftEdge = sx - cx * w;
                const rightEdge = leftEdge + w;
                if (leftEdge < -maxHalfX) sx += (-maxHalfX - leftEdge);
                else if (rightEdge > maxHalfX) sx -= (rightEdge - maxHalfX);
                const bottomEdge = sy - cy * s;
                const topEdge = bottomEdge + s;
                if (bottomEdge < -maxHalfY) sy += (-maxHalfY - bottomEdge);
                else if (topEdge > maxHalfY) sy -= (topEdge - maxHalfY);

                n.sprite.position.set(sx, sy, sz);
                n.sprite.scale.set(w, s, 1);
                n.sprite.renderOrder = isSelected ? 30 : dimmed ? 3 : 8 + Math.round(depth * 8);
                n.spriteMat.depthTest = !isSelected;
                n.spriteMat.opacity = finalAlpha;
            });

            lineData.forEach((ld) => {
                const isSelected = activeCat === ld.catIdx;
                ld.lineMat.opacity = isSelected ? 0.68 : activeCat === -1 ? 0.22 : 0.06;
            });

            renderer.render(scene, camera);
        };
        renderSkills();
    }

    function initFreelanceShowcase() {
        // 1. Interactive Desktop / Tablet / Mobile preview switcher for MadeOverInfluence
        const frame = document.getElementById("moi-device-frame");
        const devBtns = Array.from(document.querySelectorAll(".dev-btn[data-device]"));
        devBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
                const view = btn.getAttribute("data-device") || "desktop";
                if (frame) frame.setAttribute("data-view", view);
                devBtns.forEach((b) => {
                    const active = b === btn;
                    b.classList.toggle("is-active", active);
                    b.setAttribute("aria-pressed", String(active));
                });
            });
        });

        // 2. Interactive 4-step delivery timeline with animated terracotta progress spine
        const steps = Array.from(document.querySelectorAll(".wp-step"));
        const stepBtns = Array.from(document.querySelectorAll(".wp-step-btn[data-wp-step]"));
        const timeline = document.querySelector(".wp-timeline");
        const readout = document.getElementById("wp-readout");

        const setStep = (activeIdx) => {
            const pct = steps.length > 1 ? (activeIdx / (steps.length - 1)) * 100 : 0;
            if (timeline) timeline.style.setProperty("--wp-progress", `${pct.toFixed(1)}%`);
            if (readout) readout.textContent = `Step 0${activeIdx + 1} / 0${steps.length}`;
            steps.forEach((li, i) => {
                li.classList.toggle("is-active", i === activeIdx);
                li.classList.toggle("is-done", i < activeIdx);
                const btn = li.querySelector(".wp-step-btn");
                if (btn) btn.setAttribute("aria-pressed", String(i === activeIdx));
            });
        };

        stepBtns.forEach((btn) => {
            const idx = Number(btn.getAttribute("data-wp-step"));
            btn.addEventListener("mouseenter", () => setStep(idx));
            btn.addEventListener("focus", () => setStep(idx));
            btn.addEventListener("click", () => setStep(idx));
        });

        // 3. Subtle Three.js 3D wireframe horizon wave inside the dark showcase panel
        const THREE = window.THREE;
        const canvas = document.getElementById("freelance-three-canvas");
        const host = canvas?.parentElement;
        if (!THREE || !canvas || !host || REDUCED) return;

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
        } catch {
            return;
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(0x000000, 0);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(46, 1.5, 0.1, 60);
        camera.position.set(0, 1.9, 6.2);
        camera.lookAt(0, -0.4, 0);

        const planeGeo = new THREE.PlaneGeometry(14, 9, 26, 16);
        const planeMat = new THREE.MeshBasicMaterial({
            color: new THREE.Color("#ff7a45"),
            wireframe: true,
            transparent: true,
            opacity: 0.18,
        });
        const mesh = new THREE.Mesh(planeGeo, planeMat);
        mesh.rotation.x = -Math.PI / 2.2;
        mesh.position.y = -1.2;
        scene.add(mesh);

        const baseZ = new Float32Array(planeGeo.attributes.position.count);
        for (let i = 0; i < baseZ.length; i++) {
            baseZ[i] = planeGeo.attributes.position.getZ(i);
        }

        const syncMono = () => {
            const isMono = document.documentElement.classList.contains("is-mono");
            planeMat.color.set(isMono ? "#9aa3b8" : "#ff7a45");
            planeMat.opacity = isMono ? 0.14 : 0.18;
        };
        syncMono();
        new MutationObserver(syncMono).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

        const resize = () => {
            const w = host.clientWidth || 560;
            const h = host.clientHeight || 420;
            camera.aspect = w / Math.max(1, h);
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
        };
        resize();
        window.addEventListener("resize", resize, { passive: true });

        let isVisible = true;
        if ("IntersectionObserver" in window) {
            new IntersectionObserver((entries) => {
                isVisible = entries[0]?.isIntersecting ?? true;
            }, { threshold: 0.01 }).observe(host);
        }

        const clock = new THREE.Clock();
        const animate = () => {
            window.requestAnimationFrame(animate);
            if (!isVisible || document.documentElement.classList.contains("is-text")) return;
            const t = clock.getElapsedTime();
            const pos = planeGeo.attributes.position;
            for (let i = 0; i < pos.count; i++) {
                const x = pos.getX(i);
                const y = pos.getY(i);
                pos.setZ(i, baseZ[i] + Math.sin(x * 0.65 + t * 0.8) * 0.28 + Math.cos(y * 0.7 + t * 0.6) * 0.22);
            }
            pos.needsUpdate = true;
            renderer.render(scene, camera);
        };
        animate();
    }

    function boot() {
        initModes();
        initHeroThree();
        initCharacterThree();
        initSkillsThree();
        initFreelanceShowcase();
        initScrollFX();
        initMobileMenu();
        initHoverPhysics();
        initProjectsAndModal();
        initReadouts();
        initContact();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();
