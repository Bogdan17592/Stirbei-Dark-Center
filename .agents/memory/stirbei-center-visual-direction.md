---
name: Știrbei Center visual direction
description: Design preferences the user gave for the venue website.
---

The user wants the Știrbei Center website to be modern, light, bilingual in Romanian and English, and rich in photography. Avoid oversized text bands, sections that feel empty, and table-style visualizations for room layouts.

**Why:** The user explicitly requested a light theme and previously said oversized text, empty sections, and table-style room layouts made the site feel wrong.

**How to apply:** Keep section spacing compact, use visible venue photography to support key areas, make the gallery feel intentionally composed rather than scattered, and present room configurations as clear individual choices rather than a table or seating diagram.

The header should link to the About section, Gallery, and Contact only; the mobile menu should not add a divider after About.

**Why:** The user explicitly asked to keep home-section links out of the header and remove the divider.

**How to apply:** Do not add navigation links for Spaces, Events, Reservations, FAQ, or other home sections to the header.

In the Story section, keep the left text pinned at the same viewport position while the section is in view and the right-side photo scrolls; release it when the section ends and do not animate the text on scroll.

**Why:** The user reported that CSS sticky still let the text move while scrolling.

**How to apply:** Pin the text during the Story section's scroll range, release it at the section boundary, and disable reveal transforms inside that column.

The co-working service is no longer part of the public website. Its API, stored booking records, and Stripe configuration remain preserved.

**Why:** The user asked to remove co-working from the site and the implementation kept its underlying records and integration intact.

**How to apply:** Do not restore public co-working pages or booking links unless the user asks; do not delete the retained backend or booking data as part of front-end work.

The user wants the page structure to take inspiration from diwork.ro while being adapted to Știrbei Center and feeling more modern.

**Why:** The user explicitly requested similar section types and a more modern site.

**How to apply:** Use venue-relevant equivalents for process, spaces, gallery, quote/date inquiry, FAQ, location, and contact; do not fabricate prices, reviews, or live availability.

The user wants a more elegant Știrbei Center logo.

**Why:** The user explicitly said they disliked the current logo.

**How to apply:** Use a restrained typographic wordmark and architectural motif, with consistent treatment in the header and footer.

The co-working spaces shown are on floors 3 and 4, not floors 5 and 6.

**Why:** The user corrected the floor numbers.

**How to apply:** Use floors 3 and 4 in co-working copy and image labels; do not infer floor numbers from old image filenames.

The shared-office booking flow has 12 desks, charged by the day; a reservation can cover multiple selected days. Staff sets a separate daily price for each desk and can block desks by date. Until staff changes them, varied demonstration prices are used. In the customer flow, automatically assign the lowest-priced desks available across every selected date and show the assigned desks and total before checkout.

**Why:** The user explicitly requested 12 reservable desks, multi-day selection, admin-managed prices and blocks, and asked to use arbitrary sample prices until the admin configures them.

**How to apply:** Preserve the quantity dropdown and multi-date calendar. Display which desks were auto-assigned and their daily prices; calculate and validate the total as the sum of those desk rates × selected days. Keep rate changes and blocks staff-only, and do not claim an email confirmation is sent.

The co-working reservation picker should use a multi-select calendar for dates and a quantity dropdown for desks; show the daily rate and grand total in the summary instead of clickable desk tiles or a complex table.

**Why:** The user found the earlier table and individually selectable desk tiles confusing and explicitly asked for a simpler calendar-and-quantity flow.

**How to apply:** Show today and future dates only; mark and disable any date with no available desks, refresh availability periodically, and keep checkout validation authoritative. Use a legible calendar with clear selections, desk quantity beside the summary, and readable daily and full totals.
