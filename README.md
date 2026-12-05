# WelcomePass

A small, privacy-minded school pickup pass maker. Import a class list as CSV, preview a pass for each student, and print them for parents, guardians, relatives, or other authorized pickup people.

## Run it

Open `index.html` in a modern browser. No installation, account, or server is needed. The sample button shows how the passes look.

## CSV columns

Use a header row and one student per row. The app recognizes common names for these columns:

| Information | Example headers |
| --- | --- |
| Student (required) | Student Name, Child, Pupil |
| Year / grade | Year, School Year, Grade, Class |
| Parent or guardian | Parent Name, Parents, Guardian |
| Pickup person | Pickup Person, Authorized Pickup, Collector |
| Relationship (optional) | Relationship, Relation to Student |

Example:

```csv
Student Name,Year,Parent Name,Pickup Person,Relationship
Mila Chen,Year 2,Sophie Chen,Sophie Chen,Mother
Theo Williams,Year 4,Jordan Williams,Maya Williams,Aunt
```

Export the sheet as a `.csv` file before importing. If the pickup person is blank, the pass uses the parent/guardian name. If both are blank, it asks the school to confirm the pickup contact. Add a school or event name above the upload area to have it appear on each pass.

## Print

Choose **Print passes** to open your browser’s print dialog. For best results, print on letter-size paper with background graphics enabled, then cut out the passes. The layout is designed for six passes per printed sheet; exact fit may vary by browser and printer.

## Privacy

CSV data is processed in your browser and is not sent to a server or saved by this app. Student and family information is sensitive: use only the minimum information your school needs, follow your school’s authorization and release procedures, and keep printed passes secure. A printed pass is a visual aid, not a substitute for checking an authorized adult’s identity.
