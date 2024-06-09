import werkzeug.urls

from odoo import http
from odoo.http import request

ACTIVITY = [
    ('commerce', 'Commerce'),
    ('distribution_b2b', 'Distribution B2B'),
    ('service_site_installation', 'Service sur site / Installations'),
    ('nettoyage', 'Nettoyage'),
    ('Renovation', 'Rénovation'),
]


class WebsiteReferences(http.Controller):

    @http.route([
        '/references',
        '/references/<string:category>',
    ], type='http', auth="public", website=True)
    def references(self, category=None, **post):
        Reference = request.env['website.reference']
        domain = []
        if category:
            domain += [('activity', '=', category)]

        references = Reference.sudo().search(domain)

        values = {
            'references': references,
            'post': post,
            'categories': ACTIVITY,

        }
        return request.render("theme_walto.references_index", values)
