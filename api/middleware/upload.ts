import multer from 'multer';

// Use memory storage for processing before upload to Supabase
const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === 'application/pdf' ||
      file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      file.mimetype === 'text/plain' ||
      file.mimetype === 'application/json'
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, DOCX, TXT, and JSON files are allowed'));
    }
  },
});
