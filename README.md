# WelcomePass

A privacy-minded school pickup pass maker. Import a class list as CSV, optionally add student portraits, preview a pass for each student, and print them for parents, guardians, relatives, or other authorized pickup people.

## Run it

Open `index.html` in a modern browser. No installation, account, or server is needed. The sample button shows how the passes look.

## Download and fill in the class-list template

Choose **Download CSV template** on the page, open the downloaded file in Excel, Google Sheets, or another spreadsheet, and enter one student per row. Keep the header row in place, then export/download as CSV before importing.

| Column | What to enter |
| --- | --- |
| Student Name | Required student name |
| Year / Grade | Student’s year, grade, or class |
| Parent / Guardian Name | Parent or guardian name |
| Pickup Person | The adult expected to collect the student; may be a parent, relative, or other authorized adult |
| Relationship | Optional relationship to the student |
| Student ID | Optional identifier; can also match a photo filename |
| Photo Filename | Optional photo name, such as `mila-chen.jpg` |

If Pickup Person is blank, the pass uses the parent/guardian name. If both are blank, it asks the school to confirm the pickup contact. Add a school or event name above the upload area to have it appear on each pass.

## Add student photos

After importing the CSV, use the **Student photos** chooser to select multiple image files (up to 5 MB each). By default, each photo filename should match the student name, such as `Mila Chen.jpg` for `Mila Chen`. Alternatively, fill in that image’s exact filename in the CSV’s **Photo Filename** column. If you have a Student ID, a photo named with that ID is also matched. Photos are optional; passes without a matching photo show initials instead.

## Print

Choose **Print passes** to open your browser’s print dialog. For best results, print on letter-size paper with background graphics enabled, then cut out the passes. The layout is designed for six passes per printed sheet; exact fit may vary by browser or printer.

## Privacy and safe use

The CSV and selected photos are processed in your browser and are not sent to a server or saved by this app. Student portraits and family details are sensitive: use only information your school needs, get appropriate permission before using photos, follow your school’s authorization and release procedures, and keep printed passes secure. A printed pass is a visual aid, not a substitute for checking an authorized adult’s identity.
