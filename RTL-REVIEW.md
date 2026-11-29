# Right-to-left review notes (Urdu)

What to look at in a screenshot of the Urdu app (`<html dir="rtl">`). Each sweep chunk appends a section below with one line per screen or component it changed: what should be mirrored, and what must deliberately stay left to right (numbers, codes, amounts, e-mail addresses, film timelines, photographs and PDF pages). A left-to-right language must look exactly as before; compare any Hindi or English screenshot taken from the same screen.

## chunk 3
- Chat bubble (MessageBubble): their message sits on the right with its tail on the top-right corner (that corner square); my message sits on the left with its tail on the top-left corner (square). The time and ticks are at the bottom-left of the bubble and the time reads left to right. The reaction chips hang off the bottom edge, set in from the bubble's own edge. The quoted-reply bar is on the right edge of the quote.
- Chat list of messages (MessageList): the round scroll-to-bottom button and its unread count are at the bottom-left; the typing-dots bubble is on the right with its top-right corner square; the six-emoji reaction strip floats at the left above one of my messages and at the right above one of theirs.
- Chat search bar and selection bar (ChatBars): the back arrow and the reply arrow point the reading way (the back arrow points right); the up and down arrows are unchanged.
- Login box in chat (PortalLoginBox): the user ID and password are typed and aligned left to right even in Urdu; the show/hide eye stays at the right end of the password box with room for it; the numbered steps hang from the right; in the "Which password?" picker the back chevron points right and each row's chevron points left.
- Give points sheet (GivePointsFlow): back chevron points right; the search magnifier is at the right edge with the typed text starting after it; the chosen-people chips have the avatar on the right; work rows are aligned right; the amount row reads "₹" then the figure, left to right.
- Pending submission lines (PendingSubmissionPanel): the rupee amount box reads "₹" then the figure left to right; the points figure ends at the line end (left).
- GST invoice and credit-note card (GstDocuments): labels at the right edge and figures at the left edge; the invoice number and every rupee amount read left to right, the date follows the page.
- Autopay card on Payments (AutopayCard): the chevron points left; the rupee amount reads left to right. The autopay and help rows (AutopayHelpRow, HelpVideosPage) are aligned right.
- PDF reader (PdfViewer): close (x) at the right and Save at the left of the top bar; zoom buttons stacked at the bottom-left; zoom in on a page and it must open at the page's left edge, not the right.
- What's-new film (WhatsNewVideo): the Close button is at the right; the film's own timeline fills left to right.
- Outlet chip on the chat list (OutletChip): "15E" with its arrow, code left to right, spaced from the bar's end edge.
- Tab bar (TabBar): the count badge sits at the top-left corner of each icon.
- Forgot-password sheet (ForgotPasswordSheet): the close (x) is at the top-left; the e-mail, phone number or user ID is typed and shown left to right (also in the "code sent to" line).
- Lists with bullets or numbers (BatteryGuide, DuOtpAckBox, PortalLoginBox steps): bullets and numbers are on the right with the text indented from the right.
- Mock Drill scenario list (MockDrillSteps): rows aligned right, the tick of the picked row at the left end.
- Small alignment fixes with no layout change to check beyond reading side: ReactionsSheet names, KavachRow, CompanyCard, OwnWords link, the "(optional)" gap in register Field, the WhatsNew close button padding.

## chunk 2

- Chat list (ChatListPage): in the search bar the back arrow points right; each row has the avatar at the right edge, the time and the unread pill at the left edge, and the title text starts at the right.
- Chat info (ChatInfoPage): the chevron on the "Media" row points left; the row text and the count sit right-to-left.
- Media gallery links (ChatMediaPage): each web address and domain reads left to right, is flush with the right edge, and is cut with "..." at its end, not its start.
- Picture viewer (MediaViewer): the back arrow points right; the ⋮ menu opens at the left corner; swipe RIGHT goes to the next (newer) picture, swipe LEFT to the older one; while dragging, the neighbour comes in from the left for "next"; the arrow keys are mirrored (left = forward).
- Message box (Composer): the paper-plane send icon points left; the reply preview's coloured stripe is on the right edge of the quote; while holding the mic the bin sits at the right, the timer next to it, and "slide to cancel" with a right-pointing chevron near the left; sliding the finger to the RIGHT drags that hint along and turns it red ("release to cancel"), sliding left does nothing.
- Voice notes in chat (AttachmentPreview): the waveform fills from the RIGHT as it plays and the round knob sits at the played edge; dragging the knob follows the finger; the mic badge sits on the outer bottom corner of the avatar; the small remove (x) on a staged file is at the left corner and the duration badge on a video thumbnail is at the top right.
- Picture preview before sending (MediaSendPreview): send icon points left; the remove (x) badge on each small thumbnail is at its left top corner.
- Today page (TodayPage, TodayRows, AlertCard, PlannerHome, WelcomePage): every row chevron and "See all" chevron points left.
- "Your work" slider (WorkCarousel): card 1 is at the right edge; swiping LEFT moves to card 2; the ‹ › buttons are swapped (the "previous" button is at the right and points right) and the "1 of 3" count follows the card on screen.
- Pump tiles (PumpTile, TodayPage grid): the thin rules between tiles are on each tile's LEFT edge and bottom, the outer frame is a single line with no doubled border on the left; a figure with a unit (for example 24,330 L) keeps its digits and unit in that order inside the tile. KavachTile has the same rule literal and is not in this chunk (see the note at the end).
- Settings (SettingsPage): the phone number or e-mail under the name reads left to right but sits against the right edge; the log-out icon's arrow points left; row text is right-aligned.
- Delete account (DeleteAccountCard) and stop-autopay dialog (StopAutopayDialog): bullet dots are at the right of the list; the reason chips and links start at the right.
- Sign-up (RegisterPage, NewPumpRegisterPage): the back arrow points right and sits at the right edge; the SAP code box is typed left to right; the mobile and e-mail boxes were already left to right.
- Outlet picker (OutletSheet): the radio circle is at the right, the outlet code is shown in its own left-to-right run.
- SDMS / IRAS reset box (SdmsResetFlow): the show/hide eye on the new-password box is at the LEFT corner and the text never runs under it.
- Work permit (WorkPermitBox): the full-screen photo viewer's back arrow points right; the permit number reads left to right.
- Declarations (DeclarationsSteps): the send icon on the confirm button points left.
- Your videos (YourVideosCard): the green "watched" tick badge is on the thumbnail's left top corner; the play triangle still points RIGHT; the length is at the left end of the row.
- Staff finish sheet (FinalizeSubmitSheet): the remove-photo badge is at the left top corner of the photo.
- Bill banner (BillDueBanner): the hide (x) button is at the left end of the strip.
- Report screen (ReportOverlay): the Close button is at the right edge, the status badge at the left.
- Dealer outlet details (OutletDetailsCard), Kavach (KavachPage, KavachDetailSheet): the "required" mark and the "last approved" day follow their labels on the left side; the open/close chevron on the folded lists is at the left end of the row.

## chunk 1

- Chat thread, any bubble (SwipeToReply): swipe a message to the LEFT to reply. The row slides left, the round reply button shows on the right behind it and its curved arrow points right; a rightward swipe does nothing. A touch within 24 px of the RIGHT screen edge is ignored (the phone's back swipe).
- Sign-in / forced password change (PasswordInput), Dealer IDs and passwords page (LoginForm, LoginCard), chat "Wemmis" login box: the eye button is at the LEFT end of the password box and the dots stop short of it; the user ID and captcha boxes are left-aligned and read left to right.
- Wemmis forgot-password OTP: the four digit boxes read left to right (1 2 3 4) even though the page is right to left; the mobile box is left-aligned.
- Ledger Watch (passbook) report: binding holes and the pink margin rule on the RIGHT edge; columns run Date, What it was, Amount from right to left with Amount at the far left; amounts such as the rupee figure stay left to right; the charged/received arrows and the reversal icon are mirrored.
- Fuel Order report: the four-stop rail fills from the RIGHT (first stop on the right, truck marker moves leftwards) with unbroken half-lines between the stops; the tanker number plate, order number and TT number read left to right.
- Calibration Claim report: the cheque stub's coloured year panel is on the RIGHT, the two notches sit exactly on the dotted perforation, and the big rupee amount reads left to right.
- Load Plan report: the lorry drawing is NOT mirrored (cab on the left, chamber 1 beside it); the chamber and stock tables run right to left with litres at the left end; the "days left" bar grows from the right; the vehicle number in "On the way" reads left to right.
- DSR Variation report: the balance bar is a number line and keeps "short" on the left and "over" on the right; the big signed number (for example minus 120 L) and the three table values keep the minus sign on the left.
- DSR Sales report: the ledger sheet starts at the RIGHT; the Date column is pinned to the right edge while scrolling left; the fade sits on the left edge; numbers align to the end (left) of their cells; the "M"/"D" marks sit on the correct side of the figure.
- Paper Expiry report: leaves flow in from the right; the truck number tag above them reads left to right.
- Quoted portal text (the "IndianOil says" boxes in Fuel Order and the filed-paper reports): English text from the portal is left-aligned and left to right inside the right-to-left page; Urdu text there would be right-aligned.
- Chevrons that mean "open": the payment cards and the autopay screen's open-chat row, the Today setup summary "continue" row all show a LEFT-pointing chevron; the refunded chip's undo arrow is mirrored.
- Voice note review bar (before sending): trash at the right end, the send arrow points LEFT, and the "slide up to lock" pill floats above the mic on the left side. The play triangle still points right.
- Report photo frame and the picture fallback tile: the zoom badge is in the bottom-LEFT corner of the photo.
- DU OTP remarks step: the character counter "12 / 200" sits at the left end, reads left to right and does not flip to "200 / 12"; a file name link reads in its own direction.
- Guide video sheet and the setup walkthrough sheet: the title has its gap on the left, the close button is on the right of the video sheet, and the setup sheet's close button lines up with the sheet padding on the left.
- Voice transcript: the transcript text lines up by its own first letter (a Hindi or English note is left-aligned); the "more" link has its small pull-back on the right.

## Fixed 30 Nov (after chunk 3)
- `interpolate()` now wraps filled-in values in Unicode isolates for right-to-left languages; `tt_ack.tsx` uses `ms-auto`. Both still need a look in an Urdu screenshot.

## chunk 4 (leftovers)
- Page-change progress bar (NavigationProgress, `.nav-progress` in index.css): the 2px bar starts at the RIGHT end of the screen and runs to the left; Hindi and English are unchanged (starts at the left, runs right). It is the same sums with every sign turned over.
- Picture viewer (MediaViewer) and the pictures page behind it: the strip of pictures is laid out from the start edge, so the NEXT (newer) picture waits on the LEFT; swipe RIGHT turns to it, and while dragging, the finger and the strip move together on the glass. ArrowLeft goes forward and ArrowRight back (left to right: the opposite). A pull past the first picture still gives a little and asks for older ones. The swipe maths in `imageZoom.ts` and `ZoomableImage` is on the glass (right = positive) in every language; only `MediaViewer` turns it into reading terms with `dirSign()`.
- Media gallery rows (ChatMediaPage): a file name reads in its own direction (a Latin name keeps its start and is cut with "..." at its end); a web address and its domain are always left to right; all three sit flush with the right edge.
- Today tiles (PumpTile, GhostTile, KavachTile): ONE exported rule (`TILE_RULE`) draws the hairline between tiles. Left to right it hangs on each tile's right and bottom edge; right to left, on the left and bottom. No tile file keeps a copy (a test fails if one does). The big figure sits in a `bdi`, so "24,330 L" keeps its order in Urdu.
- IDs and passwords page (IdValue, PasswordValue): the user ID and the password dots / password read left to right, flush with the label above; the copy button and the Show button come after the value, so they are at the end (left) side in Urdu. The user ID box in the add form is left to right.
- Text boxes (Input primitive): `px-4` plus `pe-*` / `ps-*` in `className` works, because Tailwind writes `px-*` before `pe-*`/`ps-*`. `cn` is `clsx` only (no tailwind-merge), so both classes stay on the element; never use `pl-*`/`pr-*` as an override (they come last and win over the logical ones).
- Chat search bar (ChatSearchBar): the "3 of 12" text and the red "search failed, try again" button text sit in a `bdi`; the figures never swap to "12 of 3". Back arrow points right.
- Films and videos (WhatsNewVideo, GuideVideoSheet, chat VideoMessage): the `<video controls>` element is `dir="ltr"`, so the native play button, timeline and time keep their order in Urdu. The page's own Close buttons follow the page.
- Left alone on purpose: the hidden `<audio>` elements (no native controls drawn), the centred (`left-1/2`) hint pills and the symmetric dots on the number plate and paper tag (equal on both sides), and the four OTP digit boxes' arrow keys in WemmisLoginBox (the boxes read left to right in every language, so ArrowLeft stays "previous box").

Still open after this chunk (no browser was used, so each needs a look in the Urdu app):
- Codes inside translated sentences ("{code}" in `outlets.opening` and 6 other catalog lines, plus the `{number}`, `{mobile}`, `{email}` and `{id}` ones): `interpolate()` in `src/lib/i18n.ts` has no isolate option yet, and that file is the lead's. Until it has one, a code like "15E" next to Urdu words can have its letters and digits shuffle. Suggested change: wrap the value in U+2068 ... U+2069 (first-strong isolate) when the language reads right to left, or add an `isolate` flag to `TVars` values.
- TT acknowledgement stamp (`reports/kinds/tt_ack.tsx`, the tilted stamp uses `ml-auto`): should be `ms-auto` so the stamp sits at the end (left) in Urdu. Not in this chunk's files.
- The chunk 2 line about KavachTile having its own rule literal ("see the note at the end") is settled by this chunk: KavachTile uses `TILE_RULE`.
