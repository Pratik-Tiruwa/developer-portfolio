from typing import Any

PORTFOLIO: dict[str, Any] = {
    "profile": {
        "name": "Pratik Tiruwa",
        "first_name": "PRATIK",
        "last_name": "TIRUWA",
        "initials": "PT",
        "role": "Full-Stack Developer",
        "city": "Mumbai",
        "intro": (
            "Full-stack developer based in Mumbai. I build web applications, "
            "backend APIs, and websites for freelance clients."
        ),
        "bio": (
            "Experienced with React, Next.js, Tailwind CSS, GSAP, Framer Motion, Three.js, "
            "Node.js, Express.js, Python, FastAPI, Django, MongoDB, and PostgreSQL, focusing "
            "on clean API design, interactive interfaces, and scalable applications."
        ),
        "github_url": "https://github.com/Pratik-Tiruwa",
        "linkedin_url": "",
        "resume_url": "",
        "og_image": "images/dev-character-3d.webp",
    },
    "freelance": {
        "title": "Freelancing",
        "intro": (
            "I work with individuals, creators, and small businesses to build "
            "responsive websites, full-stack web applications, and custom backend APIs."
        ),
        "featured_project": "MadeOverInfluence",
        "featured_note": (
            "Designed and built the brand website with a responsive layout, "
            "clear visual hierarchy, and smooth cross-device experience."
        ),
        "workflow": [
            {"step": "01", "label": "Scope", "detail": "Clarify goals, pages, and technical requirements."},
            {"step": "02", "label": "Structure", "detail": "Plan responsive layouts, routes, and database schema."},
            {"step": "03", "label": "Build", "detail": "Develop frontend, backend API, and validations."},
            {"step": "04", "label": "Launch", "detail": "Test across devices, verify API flows, and hand over."},
        ],
        "services": [
            {
                "index": "01",
                "title": "Client & business websites",
                "body": "Responsive, fast-loading websites styled with Tailwind CSS and smooth interactive animations.",
                "inquiry_subject": "Freelance website inquiry",
            },
            {
                "index": "02",
                "title": "Full-stack web applications",
                "body": "React or Next.js frontends connected to Node.js, Express.js, FastAPI, or Django backends.",
                "inquiry_subject": "Full-stack web app project",
            },
            {
                "index": "03",
                "title": "Backend APIs & databases",
                "body": "Validated REST endpoints, authentication flows, and PostgreSQL or MongoDB schemas.",
                "inquiry_subject": "Backend API & database work",
            },
        ],
    },
    "capabilities": [
        {
            "index": "01",
            "title": "Frontend",
            "summary": "Component-driven interfaces, Tailwind CSS styling, and interactive animations.",
            "technologies": [
                "React",
                "Next.js",
                "Tailwind CSS",
                "JavaScript",
                "GSAP",
                "Framer Motion",
                "Three.js",
            ],
        },
        {
            "index": "02",
            "title": "Backend",
            "summary": "REST API development, request validation, and server architecture.",
            "technologies": ["Python", "FastAPI", "Django", "Node.js", "Express.js"],
        },
        {
            "index": "03",
            "title": "Databases",
            "summary": "Schema modeling, in-memory caching, and relational/document storage.",
            "technologies": ["PostgreSQL", "MongoDB", "Redis", "SQL"],
        },
        {
            "index": "04",
            "title": "Tools & DevOps",
            "summary": "Version control, CI/CD pipelines, and containerized workflows.",
            "technologies": ["Git", "GitHub", "Docker", "CI/CD Pipelines"],
        },
        {
            "index": "05",
            "title": "AI & integrations",
            "summary": "LLM API integration, prompt workflows, and third-party service webhooks.",
            "technologies": ["OpenAI API", "Gemini API", "REST Webhooks", "Resend"],
        },
    ],
    "projects": [
        {
            "slug": "ridenest",
            "index": "01",
            "title": "RideNest",
            "label": "Full-stack project",
            "filter_key": "fullstack",
            "is_freelance": False,
            "image": "images/project-ridenest.webp",
            "modal_video": "images/project-ridenest.mp4",
            "image_alt": "RideNest live ride tracking interface showing a Mumbai route map, ETA, fare breakdown, and drop OTP",
            "summary": (
                "A full-stack vehicle booking platform with real-time ride tracking, "
                "user authentication, and payment integration."
            ),
            "details": [
                "Real-time ride tracking powered by Socket.io",
                "User authentication protecting booking and payment routes",
                "MongoDB database storing bookings, vehicles, and ride status",
            ],
            "stack": ["Next.js", "MongoDB", "Socket.io", "Authentication", "Payments"],
            "github_url": "https://github.com/Pratik-Tiruwa/RideNest",
            "live_url": "https://ride-nest-one.vercel.app",
            "inquiry_subject": "Inquiry: RideNest demo",
        },
        {
            "slug": "madeoverinfluence",
            "index": "02",
            "title": "MadeOverInfluence",
            "label": "Freelancing project",
            "filter_key": "freelance",
            "is_freelance": True,
            "image": "images/project-moi.webp",
            "modal_video": "images/project-moi.mp4",
            "image_alt": "MadeOverInfluence website hero section displaying brand navigation, creator-first agency headline, and partnership call-to-action buttons",
            "summary": (
                "A freelancing project delivered for a client. Built to present their brand "
                "clearly with a responsive layout across desktop, tablet, and mobile."
            ),
            "details": [
                "Real-world freelancing project delivered for a client",
                "Responsive layout designed for desktop and mobile viewports",
                "Clean page hierarchy focused on clarity and brand presentation",
            ],
            "stack": [
                "React 19",
                "Vite",
                "Tailwind CSS",
                "TypeScript",
                "GSAP",
                "Framer Motion",
                "Zod",
                "Vercel",
                "Resend",
            ],
            "github_url": "https://github.com/Pratik-Tiruwa/MadeOverInfluence",
            "live_url": "https://madeoverinfluence.com",
            "inquiry_subject": "Inquiry: MadeOverInfluence project",
        },
    ],
}
