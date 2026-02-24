# -*- coding: utf-8 -*-

{
    "name": "Theme Walto",
    "version": "17.0.1.0.0",
    "category": "Theme/Corporate",
    "summary": "Theme for Website Walto",
    'author': "DevTalents",
    'maintainer': "DevTalents",
    'website': 'http://www.dev-talents.com',
    'support': 'contact@dev-talents.com',
    'license': 'OPL-1',
    "depends": [
        "website",
        "walto_references",
        "website_hr_recruitment",
    ],
    "data": [

        "views/templates.xml",
        "views/svgs.xml",
        "views/footer.xml",
        "views/header.xml",
        "views/home.xml",

        # Pages
        "views/pages/page_vide.xml",
        "views/pages/404.xml",
        "views/pages/login.xml",
        "views/pages/about_us.xml",
        "views/pages/references.xml",
        "views/pages/all_apps.xml",

        # Services
        "views/pages/services/bi.xml",
        "views/pages/services/odoo.xml",
        "views/pages/services/sites_web.xml",
        "views/pages/services/ai.xml",
        "views/pages/services/applications_mobile.xml",

        # Odoo
        "views/pages/odoo/developpement.xml",
        "views/pages/odoo/formation.xml",
        "views/pages/odoo/hebergement.xml",
        "views/pages/odoo/implementation.xml",
        "views/pages/odoo/integration.xml",
        "views/pages/odoo/migration.xml",
        "views/pages/odoo/personnalisation.xml",
        "views/pages/odoo/support.xml",
        "views/pages/odoo/sites_web.xml",
        "views/pages/odoo/sites_web_ecommerce.xml",

        "views/pages/facturation_electronique.xml",
        "views/pages/employes_virtuels.xml",

        "views/contact.xml",
        "views/website_hr_recruitment.xml",

    ],
    "assets": {
        'web._assets_primary_variables': [
            'theme_walto/static/src/scss/conf/primary_variables.scss',
        ],
        "web.assets_frontend": [
            'theme_walto/static/src/scss/conf/variables.scss',

            "theme_walto/static/src/css/theme.css",

            "theme_walto/static/src/scss/utility/*.scss",
            "theme_walto/static/src/scss/position/*.scss",
            "theme_walto/static/src/scss/*.scss",

            # JS
            "theme_walto/static/src/vendors/gsap/minified/gsap.min.js",
            "theme_walto/static/src/vendors/particles.min.js",
            "theme_walto/static/src/vendors/youtube/lite-yt-embed.css",
            "theme_walto/static/src/vendors/youtube/lite-yt-embed.js",
            "theme_walto/static/src/js/*.js",
        ],
    },
    'images': [
        'static/description/theme_screenshot.png',
    ],
    "installable": True,
    "auto_install": False,
    "application": False,
}
