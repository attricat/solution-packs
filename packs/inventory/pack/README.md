# Inventory

Stock levels per product, kept by goods receipts, goods issues and production orders.

## What the pack installs

- **Units, products and materials**: units of measure; products with a unique SKU and materials with a unique code, each with the base unit its stock is kept in.
- **Unit conversions**: how many base units of an item (a product or a material) another unit holds, such as Box (12 pcs).
- **Stock items**: one per item, holding its stock level in the base unit. Nobody edits a stock level directly.
- **Goods receipts (PZ)** raise stock levels and **goods issues (WZ)** lower them, numbered per year. Each document has **Lines**, one per item; a line's **Item** is a product or a material. The first receipt of an item creates its stock item.
- **Internal receipts (PW)** and **internal issues (RW)** work the same way for stock that comes in or goes out without a supplier or customer, such as own use, samples or stocktake differences. They take a **Purpose** instead of a supplier or recipient. A PW line takes an optional net cost per unit; without one it is valued at zero.
- **Production orders** with material lines and output lines (finished product, remnant or scrap), numbered ZP/2026/00001 per year.
- **Saved searches**: stock levels (lowest first), out of stock, latest receipts and latest issues.

## How stock changes

A new receipt or issue, internal or not, is a **Draft**. On its page, add its lines in the **Lines** table: the item, the quantity and, for a quantity in packs, the unit conversion. A draft changes no stock, and its lines can still be changed or removed.

Set the status to **Posted** to change the stock levels of every line at once. A quantity in a unit conversion is multiplied by the conversion's factor, and the line shows the result in base units. If any line of an issue would take a stock level below zero, posting is refused and nothing changes.

Posted documents and their lines cannot be changed or deleted, except for the prices of receipt lines, which can be entered when the invoice arrives. A draft that will not be posted can be **Cancelled**.

## Corrections

To correct a posted goods receipt or issue, create a **Goods receipt correction (PZk)** or **Goods issue correction (WZk)**, choose the **Corrected document**, and add a line for each line it changes: pick the **Corrected line** and enter the **Quantity change** in that line's unit, positive for more and negative for less. A PZk line can also take a **Corrected unit price (net)**, with or without a quantity change, such as for a supplier's corrected invoice.

Posting a correction changes the stock levels of all its lines at once, and is refused if any would go below zero. Stock valuation values less received or issued at the corrected line's cost, more received at the corrected price, and more issued at the average cost; a corrected price replaces the receipt line's price.

## Production

On a draft order's page, add the materials it uses and what it makes in the **Materials** and **Output** tables; a draft's lines can still be changed or removed.

- **Approve** the order to reserve its materials. The stock item shows the **Reserved** quantity, and issues can take only what is not reserved. If any material is short, the approval is refused and nothing is reserved.
- **Complete** the order to take the materials out of stock and receive the output lines.
- **Cancel** an approved order to release its reservation.

Once an order is approved, its material lines cannot be added, changed or removed. Output lines stay open until the order is completed, so the actual remnants and scrap can be entered first.