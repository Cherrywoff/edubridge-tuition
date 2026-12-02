-- Rudra (Class 6N, IHS Dubai) Complete Subjects & Chapters Seed
-- Run this in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Safe to run multiple times: clears old 'subjects' and 'chapters' first so there are zero conflicts.

begin;

-- 1. Remove old starter/demo subjects and chapters so nothing conflicts
delete from public.edu_records
where store_name in ('subjects', 'chapters');

-- 2. Insert all 7 Subjects (Mathematics, Science, Social Science, MSCS, English, Hindi, Computer)
insert into public.edu_records (store_name, id, student_id, data) values
('subjects', 'sub-math', 'student-rudra', jsonb_build_object(
  'id', 'sub-math',
  'name', 'Mathematics',
  'code', 'MATH',
  'color', '#2563EB',
  'description', 'Grade 6 Mathematics (NCERT / CBSE)',
  'createdAt', now()
)),
('subjects', 'sub-sci', 'student-rudra', jsonb_build_object(
  'id', 'sub-sci',
  'name', 'Science',
  'code', 'SCI',
  'color', '#059669',
  'description', 'Grade 6 Science Techbook (NCERT / CBSE)',
  'createdAt', now()
)),
('subjects', 'sub-sst', 'student-rudra', jsonb_build_object(
  'id', 'sub-sst',
  'name', 'Social Science',
  'code', 'SST',
  'color', '#D97706',
  'description', 'Grade 6 Social Science (History, Geography, Civics & Economics)',
  'createdAt', now()
)),
('subjects', 'sub-mscs', 'student-rudra', jsonb_build_object(
  'id', 'sub-mscs',
  'name', 'MSCS',
  'code', 'MSCS',
  'color', '#0891B2',
  'description', 'Moral, Social & Cultural Studies — UAE Ministry of Education (Grade 6)',
  'createdAt', now()
)),
('subjects', 'sub-eng', 'student-rudra', jsonb_build_object(
  'id', 'sub-eng',
  'name', 'English',
  'code', 'ENG',
  'color', '#7C3AED',
  'description', 'Grade 6 English Literature, Poems & Grammar',
  'createdAt', now()
)),
('subjects', 'sub-hin', 'student-rudra', jsonb_build_object(
  'id', 'sub-hin',
  'name', 'Hindi',
  'code', 'HIN',
  'color', '#DC2626',
  'description', 'Grade 6 Hindi (Second Language)',
  'createdAt', now()
)),
('subjects', 'sub-comp', 'student-rudra', jsonb_build_object(
  'id', 'sub-comp',
  'name', 'Computer',
  'code', 'COMP',
  'color', '#4F46E5',
  'description', 'Grade 6 Computer Science / IT (add chapters as needed)',
  'createdAt', now()
));

-- 3. Insert All Chapters from Uploaded Table of Contents

-- ==================== MATHEMATICS (10 Chapters) ====================
insert into public.edu_records (store_name, id, student_id, data) values
('chapters', 'ch-math-1', 'student-rudra', jsonb_build_object('id','ch-math-1','subjectId','sub-math','number',1,'name','Patterns','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-math-2', 'student-rudra', jsonb_build_object('id','ch-math-2','subjectId','sub-math','number',2,'name','Lines and Angles','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-math-3', 'student-rudra', jsonb_build_object('id','ch-math-3','subjectId','sub-math','number',3,'name','Number Play','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-math-4', 'student-rudra', jsonb_build_object('id','ch-math-4','subjectId','sub-math','number',4,'name','Data Handling','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-math-5', 'student-rudra', jsonb_build_object('id','ch-math-5','subjectId','sub-math','number',5,'name','Prime Time','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-math-6', 'student-rudra', jsonb_build_object('id','ch-math-6','subjectId','sub-math','number',6,'name','Perimeter and Area','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-math-7', 'student-rudra', jsonb_build_object('id','ch-math-7','subjectId','sub-math','number',7,'name','Fractions','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-math-8', 'student-rudra', jsonb_build_object('id','ch-math-8','subjectId','sub-math','number',8,'name','Constructions','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-math-9', 'student-rudra', jsonb_build_object('id','ch-math-9','subjectId','sub-math','number',9,'name','Symmetry','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-math-10', 'student-rudra', jsonb_build_object('id','ch-math-10','subjectId','sub-math','number',10,'name','Integers','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now()));

-- ==================== SCIENCE (13 Chapters) ====================
insert into public.edu_records (store_name, id, student_id, data) values
('chapters', 'ch-sci-1', 'student-rudra', jsonb_build_object('id','ch-sci-1','subjectId','sub-sci','number',1,'name','The Wonderful World of Science','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sci-2', 'student-rudra', jsonb_build_object('id','ch-sci-2','subjectId','sub-sci','number',2,'name','Diversity in the Living World','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sci-3', 'student-rudra', jsonb_build_object('id','ch-sci-3','subjectId','sub-sci','number',3,'name','Mindful Eating: Food and Health','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sci-4', 'student-rudra', jsonb_build_object('id','ch-sci-4','subjectId','sub-sci','number',4,'name','Exploring Magnets','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sci-5', 'student-rudra', jsonb_build_object('id','ch-sci-5','subjectId','sub-sci','number',5,'name','Measurement of Length and Time','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sci-6', 'student-rudra', jsonb_build_object('id','ch-sci-6','subjectId','sub-sci','number',6,'name','Motion and Speed','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sci-7', 'student-rudra', jsonb_build_object('id','ch-sci-7','subjectId','sub-sci','number',7,'name','Materials around Us','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sci-8', 'student-rudra', jsonb_build_object('id','ch-sci-8','subjectId','sub-sci','number',8,'name','Temperature and Its Measurement','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sci-9', 'student-rudra', jsonb_build_object('id','ch-sci-9','subjectId','sub-sci','number',9,'name','Water','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sci-10', 'student-rudra', jsonb_build_object('id','ch-sci-10','subjectId','sub-sci','number',10,'name','Methods of Separation','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sci-11', 'student-rudra', jsonb_build_object('id','ch-sci-11','subjectId','sub-sci','number',11,'name','Living Organisms and Their Characteristics','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sci-12', 'student-rudra', jsonb_build_object('id','ch-sci-12','subjectId','sub-sci','number',12,'name','Nature''s Treasures','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sci-13', 'student-rudra', jsonb_build_object('id','ch-sci-13','subjectId','sub-sci','number',13,'name','Beyond Earth','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now()));

-- ==================== SOCIAL SCIENCE (Chapters 0 to 15) ====================
insert into public.edu_records (store_name, id, student_id, data) values
('chapters', 'ch-sst-0', 'student-rudra', jsonb_build_object('id','ch-sst-0','subjectId','sub-sst','number',0,'name','Introduction to Social Science','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-1', 'student-rudra', jsonb_build_object('id','ch-sst-1','subjectId','sub-sst','number',1,'name','Locating Places On The Earth','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-2', 'student-rudra', jsonb_build_object('id','ch-sst-2','subjectId','sub-sst','number',2,'name','Latitudes and Longitudes','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-3', 'student-rudra', jsonb_build_object('id','ch-sst-3','subjectId','sub-sst','number',3,'name','Oceans and Continents','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-4', 'student-rudra', jsonb_build_object('id','ch-sst-4','subjectId','sub-sst','number',4,'name','Landforms And Life','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-5', 'student-rudra', jsonb_build_object('id','ch-sst-5','subjectId','sub-sst','number',5,'name','Timeline of History and Sources','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-6', 'student-rudra', jsonb_build_object('id','ch-sst-6','subjectId','sub-sst','number',6,'name','India, That Is Bharat','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-7', 'student-rudra', jsonb_build_object('id','ch-sst-7','subjectId','sub-sst','number',7,'name','The Beginning Of Indian Civilisation','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-8', 'student-rudra', jsonb_build_object('id','ch-sst-8','subjectId','sub-sst','number',8,'name','India''s Cultural Roots','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-9', 'student-rudra', jsonb_build_object('id','ch-sst-9','subjectId','sub-sst','number',9,'name','Unity In Diversity','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-10', 'student-rudra', jsonb_build_object('id','ch-sst-10','subjectId','sub-sst','number',10,'name','Family and Community','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-11', 'student-rudra', jsonb_build_object('id','ch-sst-11','subjectId','sub-sst','number',11,'name','Grassroot Democracy Part-I','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-12', 'student-rudra', jsonb_build_object('id','ch-sst-12','subjectId','sub-sst','number',12,'name','Local Governments In Rural Areas (Grassroot Democracy Part-II)','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-13', 'student-rudra', jsonb_build_object('id','ch-sst-13','subjectId','sub-sst','number',13,'name','Local Governments In Urban Areas (Grassroot Democracy Part-III)','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-14', 'student-rudra', jsonb_build_object('id','ch-sst-14','subjectId','sub-sst','number',14,'name','The Value Of Work','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-sst-15', 'student-rudra', jsonb_build_object('id','ch-sst-15','subjectId','sub-sst','number',15,'name','Economic Activities Around Us','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now()));

-- ==================== MSCS — Moral, Social & Cultural Studies (Units 1-7, 37 Lessons) ====================
insert into public.edu_records (store_name, id, student_id, data) values
-- Unit 1: Equality and Justice as Fairness
('chapters', 'ch-mscs-1', 'student-rudra', jsonb_build_object('id','ch-mscs-1','subjectId','sub-mscs','number',1,'name','Unit 1 (Equality & Justice) - L1: Aspects of Equality Among People','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-2', 'student-rudra', jsonb_build_object('id','ch-mscs-2','subjectId','sub-mscs','number',2,'name','Unit 1 (Equality & Justice) - L2: How is Fair Distribution Accomplished?','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-3', 'student-rudra', jsonb_build_object('id','ch-mscs-3','subjectId','sub-mscs','number',3,'name','Unit 1 (Equality & Justice) - L3: Distributive Justice','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-4', 'student-rudra', jsonb_build_object('id','ch-mscs-4','subjectId','sub-mscs','number',4,'name','Unit 1 (Equality & Justice) - L4: Standards of Distributive Justice','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-5', 'student-rudra', jsonb_build_object('id','ch-mscs-5','subjectId','sub-mscs','number',5,'name','Unit 1 (Equality & Justice) - L5: Justice in Leadership','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
-- Unit 2: Physical Health and Diet
('chapters', 'ch-mscs-6', 'student-rudra', jsonb_build_object('id','ch-mscs-6','subjectId','sub-mscs','number',6,'name','Unit 2 (Health & Diet) - L1: How Healthy is Your Lifestyle?','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-7', 'student-rudra', jsonb_build_object('id','ch-mscs-7','subjectId','sub-mscs','number',7,'name','Unit 2 (Health & Diet) - L2: Exercise and Healthy Habits','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-8', 'student-rudra', jsonb_build_object('id','ch-mscs-8','subjectId','sub-mscs','number',8,'name','Unit 2 (Health & Diet) - L3: Challenges to Health and Getting Help','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-9', 'student-rudra', jsonb_build_object('id','ch-mscs-9','subjectId','sub-mscs','number',9,'name','Unit 2 (Health & Diet) - L4: Types of Disease','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-10', 'student-rudra', jsonb_build_object('id','ch-mscs-10','subjectId','sub-mscs','number',10,'name','Unit 2 (Health & Diet) - L5: Disease Prevention','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
-- Unit 3: Perspectives of People through Time
('chapters', 'ch-mscs-11', 'student-rudra', jsonb_build_object('id','ch-mscs-11','subjectId','sub-mscs','number',11,'name','Unit 3 (Perspectives Through Time) - L1: After the Fall of the Roman Empire','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-12', 'student-rudra', jsonb_build_object('id','ch-mscs-12','subjectId','sub-mscs','number',12,'name','Unit 3 (Perspectives Through Time) - L2: The High Middle Ages of Europe','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-13', 'student-rudra', jsonb_build_object('id','ch-mscs-13','subjectId','sub-mscs','number',13,'name','Unit 3 (Perspectives Through Time) - L3: The Republic of Venice','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-14', 'student-rudra', jsonb_build_object('id','ch-mscs-14','subjectId','sub-mscs','number',14,'name','Unit 3 (Perspectives Through Time) - L4: The Late Middle Ages: The First Hundred Years'' War','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-15', 'student-rudra', jsonb_build_object('id','ch-mscs-15','subjectId','sub-mscs','number',15,'name','Unit 3 (Perspectives Through Time) - L5: Crises of the Late Middle Ages','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
-- Unit 4: Respect and Tolerance in a Diverse Community
('chapters', 'ch-mscs-16', 'student-rudra', jsonb_build_object('id','ch-mscs-16','subjectId','sub-mscs','number',16,'name','Unit 4 (Respect & Tolerance) - L1: Tolerance and Its Relation to Diversity','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-17', 'student-rudra', jsonb_build_object('id','ch-mscs-17','subjectId','sub-mscs','number',17,'name','Unit 4 (Respect & Tolerance) - L2: How Tolerance Appears in Society','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-18', 'student-rudra', jsonb_build_object('id','ch-mscs-18','subjectId','sub-mscs','number',18,'name','Unit 4 (Respect & Tolerance) - L3: Exploring Our Own Beliefs and Attitudes','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-19', 'student-rudra', jsonb_build_object('id','ch-mscs-19','subjectId','sub-mscs','number',19,'name','Unit 4 (Respect & Tolerance) - L4: Recognising Prejudice in Society','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-20', 'student-rudra', jsonb_build_object('id','ch-mscs-20','subjectId','sub-mscs','number',20,'name','Unit 4 (Respect & Tolerance) - L5: Whole School Approach to Cultural Diversity','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
-- Unit 5: How the UAE Grew into a Diverse, Inclusive Society
('chapters', 'ch-mscs-21', 'student-rudra', jsonb_build_object('id','ch-mscs-21','subjectId','sub-mscs','number',21,'name','Unit 5 (UAE Inclusive Society) - L1: Museums in the UAE','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-22', 'student-rudra', jsonb_build_object('id','ch-mscs-22','subjectId','sub-mscs','number',22,'name','Unit 5 (UAE Inclusive Society) - L2: Cultural Change','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-23', 'student-rudra', jsonb_build_object('id','ch-mscs-23','subjectId','sub-mscs','number',23,'name','Unit 5 (UAE Inclusive Society) - L3: Research on Museum Exhibits','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-24', 'student-rudra', jsonb_build_object('id','ch-mscs-24','subjectId','sub-mscs','number',24,'name','Unit 5 (UAE Inclusive Society) - L4: Preparing Exhibits','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-25', 'student-rudra', jsonb_build_object('id','ch-mscs-25','subjectId','sub-mscs','number',25,'name','Unit 5 (UAE Inclusive Society) - L5: Opening Day of the Museum','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
-- Unit 6: Impacts of Transitions in Europe
('chapters', 'ch-mscs-26', 'student-rudra', jsonb_build_object('id','ch-mscs-26','subjectId','sub-mscs','number',26,'name','Unit 6 (Transitions in Europe) - L1: The Renaissance','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-27', 'student-rudra', jsonb_build_object('id','ch-mscs-27','subjectId','sub-mscs','number',27,'name','Unit 6 (Transitions in Europe) - L2: The Printing Press','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-28', 'student-rudra', jsonb_build_object('id','ch-mscs-28','subjectId','sub-mscs','number',28,'name','Unit 6 (Transitions in Europe) - L3: The Age of Discovery','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-29', 'student-rudra', jsonb_build_object('id','ch-mscs-29','subjectId','sub-mscs','number',29,'name','Unit 6 (Transitions in Europe) - L4: The Fur and Spice Trades','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-30', 'student-rudra', jsonb_build_object('id','ch-mscs-30','subjectId','sub-mscs','number',30,'name','Unit 6 (Transitions in Europe) - L5: Gold','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-31', 'student-rudra', jsonb_build_object('id','ch-mscs-31','subjectId','sub-mscs','number',31,'name','Unit 6 (Transitions in Europe) - L6: The Age of Sail','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-32', 'student-rudra', jsonb_build_object('id','ch-mscs-32','subjectId','sub-mscs','number',32,'name','Unit 6 (Transitions in Europe) - L7: The East India and Hudson''s Bay Companies','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
-- Unit 7: Government Services
('chapters', 'ch-mscs-33', 'student-rudra', jsonb_build_object('id','ch-mscs-33','subjectId','sub-mscs','number',33,'name','Unit 7 (Government Services) - L1: How the Government Functions','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-34', 'student-rudra', jsonb_build_object('id','ch-mscs-34','subjectId','sub-mscs','number',34,'name','Unit 7 (Government Services) - L2: Modern Political Systems','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-35', 'student-rudra', jsonb_build_object('id','ch-mscs-35','subjectId','sub-mscs','number',35,'name','Unit 7 (Government Services) - L3: How Laws are Made','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-36', 'student-rudra', jsonb_build_object('id','ch-mscs-36','subjectId','sub-mscs','number',36,'name','Unit 7 (Government Services) - L4: How Laws are Interpreted','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-mscs-37', 'student-rudra', jsonb_build_object('id','ch-mscs-37','subjectId','sub-mscs','number',37,'name','Unit 7 (Government Services) - L5: Rights and Responsibilities','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now()));

-- ==================== ENGLISH (10 Units + Poems) ====================
insert into public.edu_records (store_name, id, student_id, data) values
('chapters', 'ch-eng-1', 'student-rudra', jsonb_build_object('id','ch-eng-1','subjectId','sub-eng','number',1,'name','Education | The Diary','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-eng-2', 'student-rudra', jsonb_build_object('id','ch-eng-2','subjectId','sub-eng','number',2,'name','Adventures | The Plateau of the Lost World (Sir Arthur Conan Doyle)','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-eng-3', 'student-rudra', jsonb_build_object('id','ch-eng-3','subjectId','sub-eng','number',3,'name','Celebrations | Happy Birthday! & Poem: The Mountain and the Squirrel','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-eng-4', 'student-rudra', jsonb_build_object('id','ch-eng-4','subjectId','sub-eng','number',4,'name','Body and Mind | Balancing Act','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-eng-5', 'student-rudra', jsonb_build_object('id','ch-eng-5','subjectId','sub-eng','number',5,'name','People We Admire | Fighting All Odds & Poem: The Arrow and the Song','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-eng-6', 'student-rudra', jsonb_build_object('id','ch-eng-6','subjectId','sub-eng','number',6,'name','Literature | The Case of the Missing Will (Agatha Christie)','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-eng-7', 'student-rudra', jsonb_build_object('id','ch-eng-7','subjectId','sub-eng','number',7,'name','Sports | The Race','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-eng-8', 'student-rudra', jsonb_build_object('id','ch-eng-8','subjectId','sub-eng','number',8,'name','Nature | A Trip to Remember & Poem: I Wandered Lonely as a Cloud','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-eng-9', 'student-rudra', jsonb_build_object('id','ch-eng-9','subjectId','sub-eng','number',9,'name','Media | The Mystery of the Cyber Friend (Zac O''Yeah)','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-eng-10', 'student-rudra', jsonb_build_object('id','ch-eng-10','subjectId','sub-eng','number',10,'name','Teamwork | Haircut & Poem: Stopping by Woods on a Snowy Evening','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now()));

-- ==================== HINDI (13 Chapters + Reading Sections) ====================
insert into public.edu_records (store_name, id, student_id, data) values
('chapters', 'ch-hin-1', 'student-rudra', jsonb_build_object('id','ch-hin-1','subjectId','sub-hin','number',1,'name','आज उठा मैं सबसे पहले (कविता)','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-hin-2', 'student-rudra', jsonb_build_object('id','ch-hin-2','subjectId','sub-hin','number',2,'name','सदा चैंपियन (प्रेरणात्मक कहानी)','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-hin-3', 'student-rudra', jsonb_build_object('id','ch-hin-3','subjectId','sub-hin','number',3,'name','डॉक्टर साहब (नाटक)','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-hin-4', 'student-rudra', jsonb_build_object('id','ch-hin-4','subjectId','sub-hin','number',4,'name','सबसे अच्छा पेड़ (पर्यावरण पर कथा) व प्रसिद्धि सिंह','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-hin-5', 'student-rudra', jsonb_build_object('id','ch-hin-5','subjectId','sub-hin','number',5,'name','हम सब समान (कविता)','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-hin-6', 'student-rudra', jsonb_build_object('id','ch-hin-6','subjectId','sub-hin','number',6,'name','संरक्षक राहुल (संरक्षण पर कहानी)','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-hin-7', 'student-rudra', jsonb_build_object('id','ch-hin-7','subjectId','sub-hin','number',7,'name','गुलीवर की यात्रा (यात्रा वृत्तांत) व सोने के सिक्के','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-hin-8', 'student-rudra', jsonb_build_object('id','ch-hin-8','subjectId','sub-hin','number',8,'name','साइकिल का युग लाना होगा (कविता) व योग','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-hin-9', 'student-rudra', jsonb_build_object('id','ch-hin-9','subjectId','sub-hin','number',9,'name','वे दिन भी क्या दिन थे (विदेशी कथा)','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-hin-10', 'student-rudra', jsonb_build_object('id','ch-hin-10','subjectId','sub-hin','number',10,'name','फ़सलों का त्योहार (लेख) व बापू का सपना','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-hin-11', 'student-rudra', jsonb_build_object('id','ch-hin-11','subjectId','sub-hin','number',11,'name','स्वामी की दादी (शिक्षाप्रद कहानी)','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-hin-12', 'student-rudra', jsonb_build_object('id','ch-hin-12','subjectId','sub-hin','number',12,'name','सिर्फ़ एक दिन (भावपूर्ण कहानी) व अरुणिमा सिन्हा','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now())),
('chapters', 'ch-hin-13', 'student-rudra', jsonb_build_object('id','ch-hin-13','subjectId','sub-hin','number',13,'name','चुंबक हैं धरती हमारी (कविता) व खेल-खेल में','requestedByTeacher',false,'textbookCompleted',false,'notesCompleted',false,'createdAt',now()));

commit;
