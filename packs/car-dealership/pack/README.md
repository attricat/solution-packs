# Car Dealership

A stock and web-listing catalogue for a multi-brand car dealer with showrooms in Poland and Germany.

## What the pack installs

- **Vehicles**: individual cars identified by VIN and stock number, with condition, technical data, equipment, contextual prices, a sale status and a reviewed web listing.
- **Reference data**: automotive groups, brands, models (with dimensions), a body style hierarchy, fuel types, paint colours, equipment and showrooms.
- **Markets and channels**: Poland and Germany market contexts, each with a web listing publication channel.
- **Data quality**: rules for photos, descriptions, inspection dates, stale prices, unique registration plates, sale dates and model stock.
- **Automation**: workflows that tag sold vehicles for handover, flag price changes, feature a vehicle on demand and tag stock of discontinued models.
- **Saved searches**: electric cars available now, reserved vehicles, listings awaiting review, my vehicles, Polish discounts, low-mileage used cars and a body style browser.

## Sale status

A vehicle moves from Incoming to In preparation to Available, then Reserved and Sold. Releasing a vehicle for sale, or creating it as available, needs a main photo and a listing description. Reserving it, or creating it as reserved, needs a reservation date and a salesperson; a reservation whose date has passed is reported. Selling it needs the sale date and the publish permission. Sold vehicles are locked and their files are retained for ten years; only an owner or administrator can correct a sale. Photo, description, inspection and price-review checks skip sold and archived vehicles, because a locked record cannot be fixed.

## Listing review

A listing is submitted for review and approved by an owner or administrator other than the person who submitted it. Only an owner or administrator can create a vehicle with an approved listing. Approval covers the title, description, list price, discount and main photo; changing any of them returns the listing to Draft. A web channel publishes only approved listings of available or reserved vehicles; the informational "Ready for web listing" findings list the vehicles that are not.

## Markets

Prices are in EUR by default. The Poland context overrides the price and currency in PLN, and both market contexts carry translated descriptions. Web headlines are written per channel and are not inherited.