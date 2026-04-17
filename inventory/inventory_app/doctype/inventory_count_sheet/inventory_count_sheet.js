// Copyright (c) 2026, Aymen Endris and contributors
// For license information, please see license.txt

frappe.ui.form.on('Inventory Count Sheet', {
    refresh: function (frm) {
        frm.add_custom_button(__('Fetch Items with Stock'), function () {

            if (!frm.doc.warehouse) {
                frappe.msgprint(__('Please select a warehouse first.'));
                return;
            }

            frappe.call({
                method: "frappe.client.get_list",
                args: {
                    doctype: "Bin",
                    filters: {
                        warehouse: frm.doc.warehouse,
                        actual_qty: [">", 0]
                    },
                    fields: ["item_code", "actual_qty", "valuation_rate"]
                },
                callback: function (response) {

                    if (response.message && response.message.length > 0) {

                        frm.clear_table("items");

                        let itemCodes = response.message.map(bin => bin.item_code);

                        frappe.call({
                            method: "frappe.client.get_list",
                            args: {
                                doctype: "Item",
                                filters: { name: ["in", itemCodes] },
                                fields: ["name", "item_name", "description", "stock_uom"]
                            },
                            callback: function (itemResponse) {

                                let itemDetails = {};

                                (itemResponse.message || []).forEach(item => {
                                    itemDetails[item.name] = item;
                                });

                                (response.message || []).forEach(bin => {

                                    let item = itemDetails[bin.item_code] || {};

                                    let child = frm.add_child("items");

                                    child.item_code = bin.item_code;
                                    child.item_name = item.item_name || "";
                                    child.description = item.description || "";
                                    child.uom = item.stock_uom || "";
                                    child.system_quantity = bin.actual_qty || 0;
                                    child.unit_price = bin.valuation_rate || 0;

                                    child.total_amount =
                                        (child.system_quantity || 0) *
                                        (child.unit_price || 0);
                                });

                                frm.refresh_field("items");
                            }
                        });

                    } else {
                        frappe.msgprint(__('No items with stock available in the selected warehouse.'));
                    }
                }
            });
        });
    }
});


frappe.ui.form.on('Inventory Count Sheet Table', {

    counted_quantity: function(frm, cdt, cdn) {

        let row = locals[cdt][cdn];

        let physical_count = frappe.utils.flt(row.counted_quantity);
        let stock_level = frappe.utils.flt(row.system_quantity);

        let difference = physical_count - stock_level;

        // ✅ Proper way to update field
        frappe.model.set_value(cdt, cdn, "difference", difference);

    }
});