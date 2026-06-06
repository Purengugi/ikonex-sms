const express = require('express');
const router = express.Router();

const { protect } = require('../middleware/auth');
const auth = require('../controllers/auth');
const streams = require('../controllers/streams');
const students = require('../controllers/students');
const subjects = require('../controllers/subjects');
const assessments = require('../controllers/assessments');
const reports = require('../controllers/reports');

router.post('/auth/login', auth.login);
router.get('/auth/me', protect, auth.me);

router.use(protect);

router.get('/streams', streams.getAllStreams);
router.post('/streams', streams.createStream);
router.get('/streams/:id', streams.getStreamById);
router.put('/streams/:id', streams.updateStream);
router.delete('/streams/:id', streams.deleteStream);

router.get('/students', students.getAllStudents);
router.post('/students', students.createStudent);
router.get('/students/:id', students.getStudentById);
router.put('/students/:id', students.updateStudent);
router.delete('/students/:id', students.deleteStudent);
router.get('/streams/:stream_id/students', students.getStudentsByStream);

router.get('/subjects', subjects.getAllSubjects);
router.post('/subjects', subjects.createSubject);
router.get('/subjects/:id', subjects.getSubjectById);
router.put('/subjects/:id', subjects.updateSubject);
router.delete('/subjects/:id', subjects.deleteSubject);
router.post('/subjects/assign', subjects.assignSubjectToStream);
router.delete('/subjects/stream/:stream_id/subject/:subject_id', subjects.removeSubjectFromStream);

router.post('/assessments', assessments.recordScore);
router.put('/assessments/:id', assessments.updateScore);
router.get('/assessments/student/:student_id', assessments.getStudentResults);
router.get('/assessments/class/:stream_id', assessments.getClassResults);
router.get('/grading-scales', assessments.getGradingScales);
router.put('/grading-scales/:id', assessments.updateGradingScale);

router.get('/reports/student/:student_id', reports.generateStudentReportCard);
router.get('/reports/class/:stream_id', reports.generateClassReport);

module.exports = router;
