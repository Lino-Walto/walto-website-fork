# -*- coding: utf-8 -*-
#  Part of DevTalents (www.dev-talents.com). See LICENSE file for full copyright and licensing details.

from odoo import fields, models
from odoo.tools.translate import html_translate

ACTIVITY = [
    ('commerce', 'Commerce'),
    ('distribution_b2b', 'Distribution B2B'),
    ('service_site_installation', 'Service sur site / Installations'),
    ('nettoyage', 'Nettoyage'),
    ('Renovation', 'Rénovation'),
]


class WebsiteReferences(models.Model):
    _name = 'website.reference'
    _description = "Website Reference"
    _order = 'sequence'

    sequence = fields.Integer(string='Sequence')
    name = fields.Char(string='Name')
    short_name = fields.Char(string='Short Name')
    logo = fields.Binary(string='Logo')
    description = fields.Html("Description", translate=html_translate, sanitize=False)
    address = fields.Text("Address")
    website = fields.Char("Website")
    activity = fields.Selection(ACTIVITY, 'Activity')

    def get_activity_name(self, key):
        for activity_key, activity_name in ACTIVITY:
            if activity_key == key:
                return activity_name
        return None
