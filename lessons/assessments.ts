import type { AssessmentQuestion, ResponseLanguage } from "@/types/shikshavoice";

export const ASSESSMENT_QUESTIONS: AssessmentQuestion[] = [
  // Geometry questions (5)
  {
    id: "geo-1",
    lesson: "geometry",
    difficulty: "beginner",
    promptEn:
      "A right-angled triangle has a base of 6 units and a height of 8 units. What is its area?",
    promptHi:
      "एक समकोण त्रिभुज का आधार 6 यूनिट और ऊंचाई 8 यूनिट है। इसका क्षेत्रफल कितना है?",
    expectedAnswer: 24,
    unit: "square units",
    tolerance: 0.01,
    hintsEn: [
      "Remember that the area of a triangle depends on its base and perpendicular height.",
      "Multiply the base and height, then divide by two.",
      "6 multiplied by 8 equals 48. What is half of 48?",
    ],
    hintsHi: [
      "याद रखें कि त्रिभुज का क्षेत्रफल उसके आधार और लंबवत ऊंचाई पर निर्भर करता है।",
      "आधार और ऊंचाई को गुणा करें, फिर दो से भाग दें।",
      "6 गुणा 8 बराबर 48 होता है। 48 का आधा क्या होगा?",
    ],
    explanationEn:
      "Area equals one-half times base times height, which is 0.5 times 6 times 8 equals 24 square units.",
    explanationHi:
      "क्षेत्रफल बराबर आधा गुणा आधार गुणा ऊंचाई, यानी 0.5 × 6 × 8 = 24 वर्ग यूनिट।",
  },
  {
    id: "geo-2",
    lesson: "geometry",
    difficulty: "beginner",
    promptEn:
      "A right-angled triangle has legs of 3 units and 4 units. What is the length of its hypotenuse?",
    promptHi:
      "एक समकोण त्रिभुज की दो भुजाएँ 3 यूनिट और 4 यूनिट हैं। इसके कर्ण की लंबाई कितनी है?",
    expectedAnswer: 5,
    unit: "units",
    tolerance: 0.01,
    hintsEn: [
      "Use the Pythagorean theorem: the square of the hypotenuse equals the sum of the squares of the other two sides.",
      "Square 3 and square 4, then add those two numbers together.",
      "9 plus 16 equals 25. What is the square root of 25?",
    ],
    hintsHi: [
      "पाइथागोरस प्रमेय का उपयोग करें: कर्ण का वर्ग अन्य दो भुजाओं के वर्गों के योग के बराबर होता है।",
      "3 का वर्ग और 4 का वर्ग निकालें, फिर दोनों को जोड़ें।",
      "9 जमा 16 बराबर 25 होता है। 25 का वर्गमूल क्या है?",
    ],
    explanationEn:
      "By Pythagoras theorem, 3 squared plus 4 squared is 9 plus 16 equals 25, and the square root of 25 is 5 units.",
    explanationHi:
      "पाइथागोरस प्रमेय से 3² + 4² = 9 + 16 = 25, और 25 का वर्गमूल 5 यूनिट है।",
  },
  {
    id: "geo-3",
    lesson: "geometry",
    difficulty: "beginner",
    promptEn:
      "A right-angled triangle has sides of 5 units, 12 units, and 13 units. What is its perimeter?",
    promptHi:
      "एक समकोण त्रिभुज की भुजाएँ 5, 12 और 13 यूनिट हैं। इसका परिमाप क्या है?",
    expectedAnswer: 30,
    unit: "units",
    tolerance: 0.01,
    hintsEn: [
      "Perimeter is the total distance around all three sides of the triangle.",
      "Add the lengths of all three sides together.",
      "5 plus 12 equals 17. Now add 13 to 17.",
    ],
    hintsHi: [
      "परिमाप त्रिभुज की तीनों भुजाओं की कुल लंबाई होती है।",
      "तीनों भुजाओं की लंबाई को जोड़ें।",
      "5 जमा 12 बराबर 17। अब 17 में 13 जोड़ें।",
    ],
    explanationEn: "Perimeter equals 5 plus 12 plus 13, which is 30 units.",
    explanationHi: "परिमाप = 5 + 12 + 13 = 30 यूनिट।",
  },
  {
    id: "geo-4",
    lesson: "geometry",
    difficulty: "intermediate",
    promptEn:
      "If a triangle has an area of 12 square units and its height is doubled while keeping the base unchanged, what will the new area be?",
    promptHi:
      "यदि किसी त्रिभुज का क्षेत्रफल 12 वर्ग यूनिट है और आधार को समान रखते हुए ऊंचाई को दोगुना कर दिया जाए, तो नया क्षेत्रफल क्या होगा?",
    expectedAnswer: 24,
    unit: "square units",
    tolerance: 0.01,
    hintsEn: [
      "Area is directly proportional to height when the base stays constant.",
      "Doubling the height multiplies the area by 2.",
      "Multiply 12 by 2.",
    ],
    hintsHi: [
      "जब आधार समान रहता है, तो क्षेत्रफल ऊंचाई के समानुपाती होता है।",
      "ऊंचाई दोगुनी करने पर क्षेत्रफल भी दोगुना हो जाता है।",
      "12 को 2 से गुणा करें।",
    ],
    explanationEn:
      "Because area is half of base times height, doubling the height doubles the area from 12 to 24 square units.",
    explanationHi:
      "क्योंकि क्षेत्रफल ऊंचाई के समानुपाती है, ऊंचाई दोगुनी करने पर क्षेत्रफल 12 से बढ़कर 24 वर्ग यूनिट हो जाता है।",
  },
  {
    id: "geo-5",
    lesson: "geometry",
    difficulty: "intermediate",
    promptEn:
      "In triangle ABC with a right angle at B, if angle A is 35 degrees, what is angle C in degrees?",
    promptHi:
      "समकोण त्रिभुज ABC में जहाँ कोण B 90 डिग्री है, यदि कोण A 35 डिग्री है, तो कोण C कितने डिग्री का होगा?",
    expectedAnswer: 55,
    unit: "degrees",
    tolerance: 0.01,
    hintsEn: [
      "The sum of all three angles in any triangle is always 180 degrees.",
      "Since angle B is 90 degrees, angles A and C together must add up to 90 degrees.",
      "Subtract 35 from 90.",
    ],
    hintsHi: [
      "किसी भी त्रिभुज के तीनों कोणों का योग हमेशा 180 डिग्री होता है।",
      "चूँकि कोण B 90 डिग्री है, इसलिए कोण A और C का योग 90 डिग्री होगा।",
      "90 में से 35 घटाएँ।",
    ],
    explanationEn:
      "Angles in a triangle sum to 180 degrees. 180 minus 90 minus 35 equals 55 degrees.",
    explanationHi:
      "त्रिभुज के कोणों का योग 180 डिग्री होता है। 90 में से 35 घटाने पर 55 डिग्री मिलता है।",
  },
  // Graph questions (5)
  {
    id: "graph-1",
    lesson: "graph",
    difficulty: "beginner",
    promptEn:
      "For the linear equation y = 2x + 1, what is the value of y when x equals 3?",
    promptHi:
      "रैखिक समीकरण y = 2x + 1 के लिए, जब x बराबर 3 हो, तो y का मान क्या होगा?",
    expectedAnswer: 7,
    unit: "",
    tolerance: 0.01,
    hintsEn: [
      "Substitute 3 in place of x in the equation y = 2x + 1.",
      "First multiply 2 by 3.",
      "2 times 3 is 6. Now add 1.",
    ],
    hintsHi: [
      "समीकरण y = 2x + 1 में x की जगह 3 रखें।",
      "पहले 2 को 3 से गुणा करें।",
      "2 गुणा 3 बराबर 6 होता है। अब इसमें 1 जोड़ें।",
    ],
    explanationEn: "2 times 3 plus 1 equals 6 plus 1, which is 7.",
    explanationHi: "2 × 3 + 1 = 6 + 1 = 7।",
  },
  {
    id: "graph-2",
    lesson: "graph",
    difficulty: "beginner",
    promptEn: "In the equation y = -3x + 4, what is the y-intercept?",
    promptHi: "समीकरण y = -3x + 4 में y-अंतःखंड (y-intercept) क्या है?",
    expectedAnswer: 4,
    unit: "",
    tolerance: 0.01,
    hintsEn: [
      "The y-intercept is the value of y when x equals zero.",
      "In y = mx + c, the constant term c is the y-intercept.",
      "When x is 0, -3 times 0 is 0, leaving only the constant term.",
    ],
    hintsHi: [
      "y-अंतःखंड वह मान है जब x शून्य होता है।",
      "y = mx + c में, अचर पद c ही y-अंतःखंड होता है।",
      "जब x = 0 हो, तो -3 × 0 = 0, केवल अचर पद बचता है।",
    ],
    explanationEn: "When x is 0, y equals 4, so the y-intercept is 4.",
    explanationHi: "जब x = 0, तो y = 4, इसलिए y-अंतःखंड 4 है।",
  },
  {
    id: "graph-3",
    lesson: "graph",
    difficulty: "beginner",
    promptEn: "What is the slope of the line y = 5x - 2?",
    promptHi: "रेखा y = 5x - 2 का ढलान (slope) क्या है?",
    expectedAnswer: 5,
    unit: "",
    tolerance: 0.01,
    hintsEn: [
      "In the slope-intercept form y = mx + c, m is the slope.",
      "Look at the number multiplying x.",
      "The coefficient of x is 5.",
    ],
    hintsHi: [
      "y = mx + c के रूप में, m ढलान होता है।",
      "x के साथ गुणा की गई संख्या देखें।",
      "x का गुणांक 5 है।",
    ],
    explanationEn: "In y = 5x - 2, the coefficient of x is 5, so the slope is 5.",
    explanationHi: "y = 5x - 2 में x का गुणांक 5 है, इसलिए ढलान 5 है।",
  },
  {
    id: "graph-4",
    lesson: "graph",
    difficulty: "intermediate",
    promptEn:
      "For the line y = 2x - 6, what is the x-intercept (the value of x when y equals 0)?",
    promptHi:
      "रेखा y = 2x - 6 के लिए x-अंतःखंड क्या है (जब y = 0 हो तो x का मान)?",
    expectedAnswer: 3,
    unit: "",
    tolerance: 0.01,
    hintsEn: [
      "Set y equal to 0: 0 = 2x - 6.",
      "Add 6 to both sides so that 2x = 6.",
      "Divide 6 by 2.",
    ],
    hintsHi: [
      "y को 0 के बराबर रखें: 0 = 2x - 6।",
      "दोनों तरफ 6 जोड़ें ताकि 2x = 6 हो जाए।",
      "6 को 2 से भाग दें।",
    ],
    explanationEn: "Setting y = 0 gives 2x = 6, so x = 3.",
    explanationHi: "y = 0 रखने पर 2x = 6 मिलता है, इसलिए x = 3।",
  },
  {
    id: "graph-5",
    lesson: "graph",
    difficulty: "intermediate",
    promptEn:
      "If a horizontal line passes through (0, 5), what is its slope?",
    promptHi:
      "यदि एक क्षैतिज रेखा (0, 5) से गुजरती है, तो उसका ढलान (slope) क्या है?",
    expectedAnswer: 0,
    unit: "",
    tolerance: 0.01,
    hintsEn: [
      "Slope measures how much y changes for a one-unit increase in x.",
      "Along a horizontal line, does y change as x increases?",
      "Since y does not change at all, the change in y is 0.",
    ],
    hintsHi: [
      "ढलान बताता है कि x के 1 यूनिट बढ़ने पर y कितना बदलता है।",
      "क्षैतिज रेखा पर x बढ़ने पर क्या y बदलता है?",
      "चूँकि y बिल्कुल नहीं बदलता, इसलिए ढलान शून्य है।",
    ],
    explanationEn: "Every horizontal line has a slope of 0.",
    explanationHi: "हर क्षैतिज रेखा का ढलान 0 होता है।",
  },
];

export function getQuestionsForLesson(
  lesson: "geometry" | "graph"
): AssessmentQuestion[] {
  return ASSESSMENT_QUESTIONS.filter((q) => q.lesson === lesson);
}

export function getQuestionPrompt(
  q: AssessmentQuestion,
  lang: ResponseLanguage
): string {
  return lang === "hi" ? q.promptHi : q.promptEn;
}
