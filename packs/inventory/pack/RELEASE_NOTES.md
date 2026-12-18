# Release notes

## 0.8.0

- Lines are part of their document: every receipt, issue, internal document, correction and production order lists them in an **owned records** attribute (**Lines**, **Materials**, **Output**) instead of a table of records that link to it. Deleting a document deletes its lines, and a line can't be moved to another document. Searching documents also finds them by what their lines link to, and the Explorer offers a filter per kind of line, such as **Lines contain**.
- The lines tables show the columns of each line's own table view, which now lists the unit conversion and unit cost as editable columns, so the Explorer shows them too.
- Requires Attricat 1.27.0.

## 0.7.0

- **Goods receipts** and **goods issues** are documents with several lines, one per item, listed in an editable **Lines** table (Polish **Pozycje**) on the document's page. A line takes the item, quantity and unit conversion; a receipt line also takes the **Unit price (net)**, which moved from the receipt to its lines.
- A new document is a **Draft** (Polish **Wersja robocza**) and changes no stock. Setting it to **Posted** (Polish **Zaksięgowane**) changes the stock levels of all its lines at once; if any issue line is short, posting is refused and nothing changes. A draft can be **Cancelled**. Posted documents and their lines cannot change, except for receipt line prices.
- **Internal receipts (PW)** and **internal issues (RW)** (Polish **Przyjęcia wewnętrzne (PW)** and **Rozchody wewnętrzne (RW)**) record stock that comes in or goes out without a supplier or customer, such as own use, samples or stocktake differences. They work like goods receipts and issues, with a **Purpose** (Polish **Cel**) instead of a supplier or recipient. A PW line takes an optional net cost per unit; without one, stock valuation values it at zero. Stock item pages list them, and they appear in Explore.
- **Goods receipt corrections (PZk)** and **goods issue corrections (WZk)** (Polish **Korekty przyjęcia (PZk)** and **Korekty wydania (WZk)**) correct a posted goods receipt or issue. Each line picks the corrected line and changes its quantity up or down; a PZk line can also correct the price. Stock valuation values decreases at the corrected line's cost, and a corrected price replaces the receipt line's price. Stock item pages list corrections.
- Quantities show their unit: a line's quantity in its unit conversion's unit, or in the item's base unit without one, and base quantities, stock levels and reserved quantities in the base unit. Changing a line's unit conversion shows the new unit before saving, and renaming a unit changes it everywhere.
- **Reverse record** no longer applies to receipts and issues; use a correction instead.
- Stock Valuation values the lines of every document, and **Recalculate valuation** is listed on the documents and their lines. Requires Attricat with signed movement quantities, unit suffixes (including those in incoming relationship tables) and Stock Valuation 0.3.0.
- Install 0.7.0 into a new workspace or prefix: receipts and issues saved with an earlier version cannot become documents with lines.

## 0.6.0

- Goods receipt and goods issue pages list what is entered first: number, date, item, quantity, unit conversion, then the price and supplier or the recipient, and the note. The base quantity, stock item, unit cost and value follow in a collapsed **Valuation and stock** section (Polish **Wycena i stan**), still editable. The document a record reverses is in its own collapsed **Reversal** section (Polish **Wycofanie**), out of the create form, since the **Reverse record** action sets it.
- A production order's **Material cost** and **Production cost** are in a collapsed **Costs** section (Polish **Koszty**) below its materials and output.

## 0.5.0

- Goods receipts take a **Unit price (net)** (Polish **Cena jednostkowa netto**) per unit of their quantity. It stays editable after the receipt is saved, so the price can be entered when the invoice arrives.
- Materials take a **Scrap price** (Polish **Cena złomu**) per base unit.
- Stock items, receipts, issues and production lines have read-only **Value** and **Unit cost** fields, stock items an **Average cost**, and production orders a **Material cost** and **Production cost**. The Stock Valuation extension fills them in; applying the pack installs, configures and enables it from the official extension registry.
- Stock item, receipt, issue, production order and line tables show these fields, and the stock item and production order pages list them; the order's material and output tables show each line's unit cost and value. The material table shows the scrap price.
- Product and material names are tagged for fuzzy search, so a search for another form of a word, such as "tarcze", finds "Tarcza".
- A completed or cancelled production order locks its number, planned date and note instead of every field, so stock valuation can still write its costs.
- **Recalculate valuation** (Polish **Przelicz wycenę**) shows only on stock items, goods receipts, goods issues and production orders, which list it in their detail views. Requires Attricat 1.8 and Stock Valuation 0.2.0.

## 0.4.0

- A production order's page lists its **Materials** and **Output** lines in tables, where they are edited in their cells, added as new rows and removed without leaving the order. Once the order is approved, its material lines can no longer change; output lines can still be added and changed until the order is completed.
- The **Stock item** list shows each stock item's product or material in an **Item** column. The **Browse by** panel next to the list opens on **Item**, with products and materials together.
- Goods receipts, goods issues and production lines take their item, quantity, unit conversion, stock item and base quantity from one shared **Stock line** mixin, so the four are described and validated alike.

## 0.3.0

- **Production orders** (Polish **Zlecenia produkcyjne**) with material and output lines. Approving an order reserves its materials, completing it takes them out of stock and receives the finished product, remnants and scrap, and cancelling it releases the reservation.
- Stock items show a **Reserved** quantity. Goods issues can take only the stock that is not reserved.

## 0.2.0

- Materials next to products. Receipts, issues, stock items and unit conversions link to an **Item** (Polish **Towar**), which is a product or a material.

## 0.1.0

- Initial release with units, products, unit conversions, stock items, goods receipts and issues with reversals, saved searches and Polish translations.