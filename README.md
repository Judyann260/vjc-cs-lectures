# DM Lectures: Faculty Curriculum Management System

A static website for Judy Ann Joy (Assistant Professor, CSE, VJCET). Built with HTML, CSS and vanilla JavaScript. Content comes from local JSON files, so there is nothing to install or build.

## Run it
The pages load JSON with `fetch`, so opening the HTML files directly (file://) will not work. Use VS Code with the **Live Server** extension: right-click `index.html` and choose **Open with Live Server**. Any static host also works.

## Folder structure
```
index.html subjects.html subject.html archive.html profile.html
css/style.css   js/config.js   js/app.js
assets/faculty-photo.jpg   assets/college-logo.png
materials/academic-index.json
materials/<year>/<BRANCH>/<SEM>/<subject>/subject.json, materials.json, modules/module-01..04, assignments, ...
```

## Customize
- **Faculty details, title, welcome message:** edit `js/config.js`. Empty values hide their sections (biography, expertise, research interests, publications, achievements, profile links).
- **Photo / logo:** replace `assets/faculty-photo.jpg` and `assets/college-logo.png` (keep the names, or change the paths in config.js).
- **Current academic year:** change `currentAcademicYear` in config.js. Earlier years show in the Academic Archive.

## Add a subject (also covers new year, branch, semester)
1. Create `materials/2027-2028/ECE/S3/signals/` with the module folders you need.
2. Create `subject.json` there (copy the Discrete Mathematics one) and list the modules.
3. Create `materials.json` with `{"resources": []}`.
4. Add an entry to `materials/academic-index.json`:
```json
{"id":"2027-2028-ece-s3-signals","academicYear":"2027-2028","branch":"ECE","branchName":"Electronics and Communication Engineering","semester":"S3","name":"Signals","code":"","path":"materials/2027-2028/ECE/S3/signals/"}
```
Filters pick up new years, branches and semesters automatically. No code changes.

## Add a module
Create the folder, add `{"id":"module-05","name":"Module 5"}` to `subject.json`, then register materials with `"moduleId":"module-05"`.
Rename modules by editing `name` in `subject.json`.

## Add learning materials
Put the file in the right folder, then add to `materials.json`:
```json
{"title":"Module 1 notes","category":"lecture-notes","moduleId":"module-01","fileType":"pdf","path":"modules/module-01/notes.pdf","description":"Sets and logic"}
```
`path` is relative to the subject folder. Categories: syllabus, lecture-notes, presentations, assignments, lab-manuals, sample-programs, internal-exams, university-papers, references, additional. Preview works for PDF, images, txt, md and source code (shown as text, never run). Other types download only.

## Troubleshooting
- **"Could not load content":** you opened the file directly; use Live Server.
- **Subject missing:** check the `id` and `path` in academic-index.json (path ends with `/`).
- **Preview fails:** the file path in materials.json does not match the real file.
- **Invalid JSON:** look for a missing comma or quote.

Files marked DEMONSTRATION MATERIAL are samples, not official syllabus content. Publish only material you are authorised to share.
