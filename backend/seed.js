const dotenv = require('dotenv');
const initDatabaseConnection = require('./config/database');

const User = require('./models/User');
const Question = require('./models/Question');
const Exam = require('./models/Exam');
const Result = require('./models/Result');

dotenv.config();

const randomizeOrder = (items) => {
  for (let idx = items.length - 1; idx > 0; idx--) {
    const swapIdx = Math.floor(Math.random() * (idx + 1));
    [items[idx], items[swapIdx]] = [items[swapIdx], items[idx]];
  }
  return items;
};

const buildChoiceSet = (correctText, distractorTexts) => {
  let uniqueWrongs = [...new Set(distractorTexts)].filter((item) => item !== correctText);
  while (uniqueWrongs.length < 3) {
    uniqueWrongs.push(`${correctText} wrong ${uniqueWrongs.length}`);
  }
  uniqueWrongs = uniqueWrongs.slice(0, 3);

  const rawChoices = [
    { text: correctText, isCorrect: true },
    { text: uniqueWrongs[0], isCorrect: false },
    { text: uniqueWrongs[1], isCorrect: false },
    { text: uniqueWrongs[2], isCorrect: false }
  ];

  randomizeOrder(rawChoices);

  const optionKeys = ['A', 'B', 'C', 'D'];
  let answerKey = '';
  const options = rawChoices.map((choice, idx) => {
    if (choice.isCorrect) answerKey = optionKeys[idx];
    return { key: optionKeys[idx], text: choice.text };
  });

  return { options, correctAnswer: answerKey };
};

const LITERATURE_CORPUS = [
  { author: 'Nguyễn Du', work: 'Truyện Kiều', type: 'Truyện thơ' },
  { author: 'Nam Cao', work: 'Chí Phèo', type: 'Truyện ngắn' },
  { author: 'Kim Lân', work: 'Vợ Nhặt', type: 'Truyện ngắn' },
  { author: 'Tố Hữu', work: 'Việt Bắc', type: 'Thơ' },
  { author: 'Hồ Xuân Hương', work: 'Bánh Trôi Nước', type: 'Thơ' },
  { author: 'Xuân Diệu', work: 'Vội Vàng', type: 'Thơ' },
  { author: 'Huy Cận', work: 'Tràng Giang', type: 'Thơ' },
  { author: 'Nguyễn Tuân', work: 'Người lái đò sông Đà', type: 'Tùy bút' },
  { author: 'Tô Hoài', work: 'Vợ chồng A Phủ', type: 'Truyện ngắn' },
  { author: 'Quang Dũng', work: 'Tây Tiến', type: 'Thơ' },
  { author: 'Nguyễn Minh Châu', work: 'Chiếc thuyền ngoài xa', type: 'Truyện ngắn' },
  { author: 'Lưu Quang Vũ', work: 'Hồn Trương Ba, da hàng thịt', type: 'Kịch' },
  { author: 'Nguyễn Trãi', work: 'Bình Ngô đại cáo', type: 'Cáo' },
  { author: 'Hàn Mặc Tử', work: 'Đây thôn Vĩ Dạ', type: 'Thơ' },
  { author: 'Thạch Lam', work: 'Hai đứa trẻ', type: 'Truyện ngắn' },
  { author: 'Vũ Trọng Phụng', work: 'Số đỏ', type: 'Tiểu thuyết' },
  { author: 'Nam Cao', work: 'Đời thừa', type: 'Truyện ngắn' },
  { author: 'Thanh Thảo', work: 'Đàn ghi ta của Lor-ca', type: 'Thơ' },
  { author: 'Nguyễn Khoa Điềm', work: 'Đất Nước', type: 'Trường ca' },
  { author: 'Xuân Quỳnh', work: 'Sóng', type: 'Thơ' },
  { author: 'Nguyễn Trung Thành', work: 'Rừng xà nu', type: 'Truyện ngắn' },
  { author: 'Hoàng Phủ Ngọc Tường', work: 'Ai đã đặt tên cho dòng sông', type: 'Bút ký' },
  { author: 'Lý Bạch', work: 'Hoàng Hạc Lâu', type: 'Thơ Đường' },
  { author: 'Đỗ Phủ', work: 'Thu Hứng', type: 'Thơ Đường' },
  { author: 'Hồ Chí Minh', work: 'Tuyên ngôn Độc lập', type: 'Văn chính luận' },
  { author: 'Hồ Chí Minh', work: 'Nhật ký trong tù', type: 'Thơ' },
  { author: 'Chế Lan Viên', work: 'Tiếng hát con tàu', type: 'Thơ' },
  { author: 'Nguyễn Khuyến', work: 'Thu Điếu', type: 'Thơ' },
  { author: 'Tố Hữu', work: 'Từ ấy', type: 'Thơ' },
  { author: 'Nguyễn Ái Quốc', work: 'Vi hành', type: 'Truyện ngắn' }
];

const VOCAB_CORPUS = [
  { word: 'Beautiful', mean: 'Đẹp', syn: 'Pretty' },
  { word: 'Fast', mean: 'Nhanh', syn: 'Quick' },
  { word: 'Happy', mean: 'Hạnh phúc', syn: 'Joyful' },
  { word: 'Difficult', mean: 'Khó khăn', syn: 'Hard' },
  { word: 'Important', mean: 'Quan trọng', syn: 'Vital' },
  { word: 'Start', mean: 'Bắt đầu', syn: 'Begin' },
  { word: 'Smart', mean: 'Thông minh', syn: 'Clever' },
  { word: 'Big', mean: 'To lớn', syn: 'Huge' },
  { word: 'Small', mean: 'Nhỏ bé', syn: 'Tiny' },
  { word: 'Rich', mean: 'Giàu có', syn: 'Wealthy' },
  { word: 'Tired', mean: 'Mệt mỏi', syn: 'Exhausted' },
  { word: 'Funny', mean: 'Hài hước', syn: 'Hilarious' },
  { word: 'Sad', mean: 'Buồn bã', syn: 'Unhappy' },
  { word: 'Angry', mean: 'Tức giận', syn: 'Furious' },
  { word: 'Scared', mean: 'Sợ hãi', syn: 'Afraid' },
  { word: 'Delicious', mean: 'Ngon', syn: 'Tasty' },
  { word: 'Clean', mean: 'Sạch sẽ', syn: 'Spotless' },
  { word: 'Dirty', mean: 'Bẩn', syn: 'Filthy' },
  { word: 'Easy', mean: 'Dễ dàng', syn: 'Simple' },
  { word: 'Cheap', mean: 'Rẻ', syn: 'Inexpensive' },
  { word: 'Interesting', mean: 'Thú vị', syn: 'Fascinating' },
  { word: 'Boring', mean: 'Nhàm chán', syn: 'Dull' },
  { word: 'Cold', mean: 'Lạnh', syn: 'Chilly' },
  { word: 'Hot', mean: 'Nóng', syn: 'Boiling' },
  { word: 'Dangerous', mean: 'Nguy hiểm', syn: 'Risky' },
  { word: 'Safe', mean: 'An toàn', syn: 'Secure' },
  { word: 'Strong', mean: 'Mạnh mẽ', syn: 'Powerful' },
  { word: 'Weak', mean: 'Yếu đuối', syn: 'Fragile' },
  { word: 'New', mean: 'Mới', syn: 'Modern' },
  { word: 'Old', mean: 'Cũ', syn: 'Ancient' }
];

randomizeOrder(LITERATURE_CORPUS);
randomizeOrder(VOCAB_CORPUS);

const makeMathItem = (grade, difficulty, authorId, itemIndex) => {
  let content;
  let answerValue;
  let distractors;
  const stepSeed = itemIndex + 1;

  if (difficulty === 'easy') {
    if (stepSeed % 3 === 0) {
      const leftVal = stepSeed * 2 + 10;
      const rightVal = stepSeed + 5;
      answerValue = leftVal + rightVal;
      content = `Tính: ${leftVal} + ${rightVal} = ?`;
      distractors = [answerValue + 1, answerValue - 1, answerValue + 10];
    } else if (stepSeed % 3 === 1) {
      const leftVal = (stepSeed % 10) + 2;
      const rightVal = (stepSeed % 9) + 2;
      answerValue = leftVal * rightVal;
      content = `Tính: ${leftVal} x ${rightVal} = ?`;
      distractors = [answerValue + leftVal, answerValue - rightVal, answerValue + 1];
    } else {
      const numVal = stepSeed + 10;
      content = `Số liền trước của số ${numVal} là số nào?`;
      answerValue = numVal - 1;
      distractors = [numVal + 1, numVal + 2, numVal - 2];
    }
  } else if (difficulty === 'medium') {
    if (stepSeed % 2 === 0) {
      const unknownX = (stepSeed % 10) + 2;
      const factor = (stepSeed % 5) + 2;
      const rhsVal = unknownX * factor + stepSeed;
      content = `Tìm x biết: ${factor}x = ${rhsVal} - ${stepSeed}`;
      answerValue = unknownX;
      distractors = [unknownX + 1, unknownX - 1, factor];
    } else {
      const sideLen = (stepSeed % 8) + 3;
      content = `Diện tích hình vuông có cạnh bằng ${sideLen}m là?`;
      answerValue = sideLen * sideLen;
      distractors = [sideLen * 4, sideLen * sideLen + 2, (sideLen + 1) * (sideLen + 1)];
    }
  } else if (stepSeed % 2 === 0) {
    const power = (stepSeed % 4) + 2;
    const coeff = stepSeed;
    content = `Đạo hàm của hàm số y = x^${power} - ${coeff}x + 1 là?`;
    answerValue = `${power}x^${power - 1} - ${coeff}`;
    distractors = [`${power}x^${power} - ${coeff}`, `x^${power - 1} + ${coeff}`, `${power}x - ${coeff}`];
  } else {
    const logInput = Math.pow(2, (stepSeed % 4) + 2);
    content = `Giá trị của log2(${logInput}) là bao nhiêu?`;
    answerValue = (stepSeed % 4) + 2;
    distractors = [answerValue + 1, answerValue - 1, logInput];
  }

  const { options, correctAnswer } = buildChoiceSet(String(answerValue), distractors.map(String));

  return {
    subject: 'Toán',
    grade,
    difficulty,
    content,
    options,
    correctAnswer,
    explanation: `Kết quả đúng là ${answerValue}`,
    author: authorId
  };
};

const makeLiteratureItem = (grade, difficulty, authorId, itemIndex) => {
  let content;
  let answerValue;
  let distractors;
  const entry = LITERATURE_CORPUS[itemIndex % LITERATURE_CORPUS.length];
  const remainingEntries = LITERATURE_CORPUS.filter((x) => x.work !== entry.work);

  if (difficulty === 'easy') {
    content = `Tác giả của tác phẩm "${entry.work}" là ai?`;
    answerValue = entry.author;
    distractors = randomizeOrder([...remainingEntries]).slice(0, 3).map((item) => item.author);
  } else if (difficulty === 'medium') {
    if (itemIndex % 2 === 0) {
      content = `Tác phẩm "${entry.work}" thuộc thể loại nào?`;
      answerValue = entry.type;
      const genreList = ['Thơ', 'Truyện ngắn', 'Tiểu thuyết', 'Kịch', 'Tùy bút', 'Cáo'].filter((t) => t !== entry.type);
      distractors = randomizeOrder(genreList).slice(0, 3);
    } else {
      content = `Đâu là một sáng tác của ${entry.author}?`;
      answerValue = entry.work;
      distractors = randomizeOrder([...remainingEntries]).slice(0, 3).map((item) => item.work);
    }
  } else {
    const theoryPool = [
      { q: 'Biện pháp tu từ nào dùng tên gọi sự vật này để chỉ sự vật khác dựa trên quan hệ tương cận?', a: 'Hoán dụ', w: ['Ẩn dụ', 'So sánh', 'Nhân hóa'] },
      { q: 'Trào lưu văn học nào đề cao cái tôi cá nhân và cảm xúc mãnh liệt?', a: 'Lãng mạn', w: ['Hiện thực', 'Cổ điển', 'Siêu thực'] },
      { q: 'Chi tiết "bát cháo hành" trong tác phẩm Chí Phèo mang ý nghĩa gì?', a: 'Tình người và sự hoàn lương', w: ['Sự đói khát', 'Sự trả thù', 'Sự giàu sang'] },
      { q: 'Nguyên lý "Tảng băng trôi" là phong cách nghệ thuật của ai?', a: 'Hemingway', w: ['Lỗ Tấn', 'Shakespear', 'Victor Hugo'] }
    ];
    const picked = theoryPool[itemIndex % theoryPool.length];
    content = picked.q;
    answerValue = picked.a;
    distractors = picked.w;
  }

  const { options, correctAnswer } = buildChoiceSet(answerValue, distractors);

  return {
    subject: 'Ngữ văn',
    grade,
    difficulty,
    content,
    options,
    correctAnswer,
    explanation: `Đáp án chính xác: ${answerValue}`,
    author: authorId
  };
};

const makeEnglishItem = (grade, difficulty, authorId, itemIndex) => {
  let content;
  let answerValue;
  let distractors;
  const entry = VOCAB_CORPUS[itemIndex % VOCAB_CORPUS.length];
  const remainingEntries = VOCAB_CORPUS.filter((x) => x.word !== entry.word);

  if (difficulty === 'easy') {
    if (itemIndex % 2 === 0) {
      content = `What is the meaning of the word "${entry.word}"?`;
      answerValue = entry.mean;
      distractors = randomizeOrder([...remainingEntries]).slice(0, 3).map((item) => item.mean);
    } else {
      content = `Select a synonym for "${entry.word}":`;
      answerValue = entry.syn;
      distractors = randomizeOrder([...remainingEntries]).slice(0, 3).map((item) => item.syn);
    }
  } else if (difficulty === 'medium') {
    const grammarPool = [
      { q: 'She _____ to London last year.', a: 'went', w: ['go', 'goes', 'gone'] },
      { q: 'We _____ playing football now.', a: 'are', w: ['is', 'am', 'be'] },
      { q: 'He has _____ this book twice.', a: 'read', w: ['reads', 'reading', 'readed'] },
      { q: 'They enjoy _____ movies.', a: 'watching', w: ['watch', 'watched', 'to watch'] },
      { q: 'I am interested _____ learning English.', a: 'in', w: ['on', 'at', 'about'] },
      { q: 'The car is _____ than the bike.', a: 'faster', w: ['fast', 'fastest', 'more fast'] }
    ];
    const picked = grammarPool[itemIndex % grammarPool.length];
    content = picked.q;
    answerValue = picked.a;
    distractors = picked.w;
  } else {
    const advancedPool = [
      { q: 'If I _____ a billionaire, I would travel the world.', a: 'were', w: ['am', 'was', 'been'] },
      { q: 'By the time she arrived, the train _____.', a: 'had left', w: ['left', 'has left', 'leaves'] },
      { q: 'Not only _____ beautiful but she is also intelligent.', a: 'is she', w: ['she is', 'she was', 'was she'] },
      { q: 'I wish I _____ known the truth earlier.', a: 'had', w: ['have', 'did', 'would'] }
    ];
    const picked = advancedPool[itemIndex % advancedPool.length];
    content = picked.q;
    answerValue = picked.a;
    distractors = picked.w;
  }

  const { options, correctAnswer } = buildChoiceSet(answerValue, distractors);

  return {
    subject: 'Tiếng Anh',
    grade,
    difficulty,
    content,
    options,
    correctAnswer,
    explanation: `Correct Answer: ${answerValue}`,
    author: authorId
  };
};

const populateSampleDatabase = async () => {
  try {
    await initDatabaseConnection();

    await User.deleteMany({});
    await Question.deleteMany({});
    await Exam.deleteMany({});
    await Result.deleteMany({});

    const adminAccount = new User({
      hoTen: 'Admin User',
      username: 'Admin User',
      email: 'admin@test.com',
      role: 'admin',
      password: '123'
    });
    await adminAccount.save();

    const teacherAccount = new User({
      hoTen: 'Demo Teacher',
      username: 'Demo Teacher',
      email: 'teacher@test.com',
      role: 'teacher',
      password: '123'
    });
    await teacherAccount.save();

    const currentTime = new Date();
    const baseExamQuestions = [
      { questionText: '10 + 10 = ?', options: ['20', '30', '40', '50'], correctOption: 0 },
      { questionText: '20 + 20 = ?', options: ['30', '40', '50', '60'], correctOption: 1 },
      { questionText: '5 x 5 = ?', options: ['10', '15', '20', '25'], correctOption: 3 }
    ];

    const generatedBank = [];
    const gradeLevels = ['11', '12'];
    const subjectNames = ['Toán', 'Ngữ văn', 'Tiếng Anh'];
    const difficultyLevels = ['easy', 'medium', 'hard'];
    const quotaPerTier = { easy: 20, medium: 20, hard: 10 };

    let sequenceCursor = 0;

    for (const gradeLevel of gradeLevels) {
      for (const subjectName of subjectNames) {
        for (const tier of difficultyLevels) {
          const itemQuota = quotaPerTier[tier];
          for (let i = 0; i < itemQuota; i++) {
            sequenceCursor++;
            if (subjectName === 'Toán') {
              generatedBank.push(makeMathItem(gradeLevel, tier, teacherAccount._id, sequenceCursor));
            } else if (subjectName === 'Ngữ văn') {
              generatedBank.push(makeLiteratureItem(gradeLevel, tier, teacherAccount._id, sequenceCursor));
            } else {
              generatedBank.push(makeEnglishItem(gradeLevel, tier, teacherAccount._id, sequenceCursor));
            }
          }
        }
      }
    }

    if (generatedBank.length) {
      await Question.insertMany(generatedBank);
    }

    const upcomingAssessment = new Exam({
      title: 'Kiểm tra Sắp tới',
      description: 'Bài thi thử nghiệm trạng thái Upcoming',
      subject: 'Toán',
      grade: '11',
      durationMinutes: 30,
      startTime: new Date(currentTime.getTime() + 2 * 24 * 60 * 60 * 1000),
      endTime: new Date(currentTime.getTime() + 2 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000),
      questions: baseExamQuestions,
      creator: teacherAccount._id
    });

    const ongoingAssessment = new Exam({
      title: 'Kiểm tra Đang diễn ra',
      description: 'Bài thi thử nghiệm trạng thái Ongoing',
      subject: 'Vật Lý',
      grade: '12',
      durationMinutes: 60,
      startTime: new Date(currentTime.getTime() - 30 * 60 * 1000),
      endTime: new Date(currentTime.getTime() + 30 * 60 * 1000),
      questions: baseExamQuestions,
      creator: teacherAccount._id
    });

    const finishedAssessment = new Exam({
      title: 'Kiểm tra Đã kết thúc',
      description: 'Bài thi thử nghiệm trạng thái Finished',
      subject: 'Hóa Học',
      grade: '12',
      durationMinutes: 45,
      startTime: new Date(currentTime.getTime() - 4 * 24 * 60 * 60 * 1000),
      endTime: new Date(currentTime.getTime() - 2 * 24 * 60 * 60 * 1000),
      questions: baseExamQuestions,
      creator: teacherAccount._id
    });

    await upcomingAssessment.save();
    await ongoingAssessment.save();
    await finishedAssessment.save();

    const studentAccount = new User({
      hoTen: 'Demo Student',
      username: 'Demo Student',
      email: 'student@test.com',
      role: 'student',
      password: '123'
    });
    await studentAccount.save();

    const demoSubmission = new Result({
      student: studentAccount._id,
      hoTen: studentAccount.hoTen,
      exam: finishedAssessment._id,
      answers: finishedAssessment.questions.map((q) => ({
        questionText: q.questionText,
        selectedOption: q.correctOption,
        correctOption: q.correctOption,
        isCorrect: true
      })),
      score: 10,
      totalQuestions: finishedAssessment.questions.length,
      correctCount: finishedAssessment.questions.length,
      completedAt: new Date(currentTime.getTime() - 2 * 24 * 60 * 60 * 1000 + 1000)
    });
    await demoSubmission.save();

    console.log('Seed completed successfully');
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

populateSampleDatabase();
