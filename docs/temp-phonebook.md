# SP Phonebook – Free Online Contact Manager

## Save temporary contacts without cluttering your phone's contact list.

Save, organise and manage temporary contacts without adding them to your phone's contact list. Quickly call, text or WhatsApp anyone, add notes, categorise contacts and import or export your phonebook. Works offline, with no signup required and all data stored locally on your device.

create a new utility tool /temp-phonebook.  

### Essential features
- Add, edit and delete contacts.
- Name, phone number, category and notes.
- Default categories (delivery agent, cab driver, etc.), user can add more categories with custom color.
- Search by name, number or notes.
- Filter by category.
- Import and export contacts as CSV.
- Automatic local storage with offline access.
- country code india +91 added by default in number field, but can change in settings.
- long press phone number copies to clipboard, show toast message.

### Additional features worth adding
- Duplicate detection,	Avoid saving the same number twice	
- Pin contacts,	Keep important contacts at the top	
- Bulk delete,	Remove multiple contacts at once	
- csv export and import, (name,number,category,note)  
- Category colours,	Easily distinguish contact groups  
- Warning alert before delete, cannot undo action.  
- Sort contacts by recently added or frequently used (i.e when clicked on action button) or alphabetical order.  
- Show indicator when there is content inside note.  	

### Technical implementation
- IndexedDB (Dexie.js): Persistent local contact storage.
- Papa Parse (papaparse): CSV import and export.
- Vite PWA: Installation and offline functionality.
- URI schemes: Quick communication actions.  
    Phone call,	tel:+919XXXXXXXXX  
    SMS,	sms:+919XXXXXXXXX  
    WhatsApp chat,	https://wa.me/919XXXXXXXXX

### UI
+------+-----+----------+------+  
| Name                  |category|  
+------+-----+----------+------+  
| call | sms | whatsapp | note |  
+------+-----+----------+------+
