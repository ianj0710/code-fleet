const topics = {
 '1.1':'Systems architecture','1.2':'Memory and storage','1.3':'Networks, connections and protocols','1.4':'Network security','1.5':'Systems software','1.6':'Ethical, legal, cultural and environmental impacts',
 '2.1':'Algorithms','2.2':'Programming fundamentals','2.3':'Producing robust programs','2.4':'Boolean logic','2.5':'Programming languages and IDEs'
};
export {topics};

export const courses = {
  r13: {
    title: 'KS3 Computing',
    board: 'R12 and R13',
    topics: {
      '1': 'Digital Citizenship', '2': 'Computer Hardware',
      '3': 'Computational Thinking', '4': 'Flowcharts',
      '5': 'Digital Safety (iDEA)', '6': 'AI Passport'
    },
    filters: {}
  },
  ocr: {
    title: 'GCSE Computer Science', board: 'OCR J277', topics,
    filters: { '1.': 'Paper 1', '2.': 'Paper 2' }
  },
  eduqas: {
    title: 'GCSE Business', board: 'Eduqas',
    topics: {
      '1': 'Business activity', '2': 'Influences on business', '3': 'Business operations',
      '4': 'Finance', '5': 'Marketing', '6': 'Human resources'
    },
    filters: {}
  },
  edexcel: {
    title: 'GCSE Business', board: 'Pearson Edexcel 1BS0',
    topics: {
      '1.1': 'Enterprise and entrepreneurship', '1.2': 'Spotting a business opportunity',
      '1.3': 'Putting a business idea into practice', '1.4': 'Making the business effective',
      '1.5': 'Understanding external influences on business', '2.1': 'Growing the business',
      '2.2': 'Making marketing decisions', '2.3': 'Making operational decisions',
      '2.4': 'Making financial decisions', '2.5': 'Making human resource decisions'
    },
    filters: { '1.': 'Theme 1', '2.': 'Theme 2' }
  }
};

export const topicKey = (course, topic) => course === 'ocr' ? topic : `${course}:${topic}`;
