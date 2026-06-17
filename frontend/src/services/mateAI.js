import { MEDICAL_DISCLAIMER } from "./healthMetrics.js";
import { getDayEntry, getGoals, getSession } from "./storage.js";

// ─────────────────────────────────────────────
// MEDICINE DATABASE
// ─────────────────────────────────────────────

const MEDICINES = {
  paracetamol: {
    also: ["acetaminophen", "tylenol", "calpol", "dolo", "crocin"],
    uses: "Relieves mild to moderate pain — headache, toothache, back pain, period pain, muscle aches — and reduces fever.",
    how: "Blocks pain signals in the brain and resets the body's temperature regulation centre.",
    dose: "Adults: 500mg–1000mg every 4–6 hours as needed. Maximum 4000mg per day. Children: dose based on weight — always follow the label.",
    precautions: "Do not exceed the recommended dose. Avoid alcohol. Use with caution if you have liver problems or are fasting.",
    sideEffects: "Very safe at normal doses. Overdose — even slightly above the limit — can cause serious, irreversible liver damage.",
    tip: "One of the safest pain relievers in the world when used correctly. Space doses evenly."
  },
  ibuprofen: {
    also: ["brufen", "advil", "nurofen", "combiflam"],
    uses: "Reduces pain, fever, and inflammation. Good for muscle pain, arthritis, dental pain, period cramps, headaches, and injuries.",
    how: "Blocks prostaglandins — chemicals that cause inflammation, pain, and fever.",
    dose: "Adults: 200mg–400mg every 4–6 hours with food. Maximum 1200mg per day without medical supervision.",
    precautions: "Always take with food or milk to protect the stomach lining. Avoid if you have kidney disease, stomach ulcers, or heart disease.",
    sideEffects: "Stomach upset, heartburn, nausea. Long-term use can affect kidneys and stomach lining.",
    tip: "Never take on an empty stomach. If you need it for more than 3 days, speak to a doctor."
  },
  aspirin: {
    also: ["disprin", "ecotrin", "loprin"],
    uses: "Pain relief, fever reduction, anti-inflammatory. Low-dose aspirin is used to prevent blood clots, heart attacks, and strokes.",
    how: "Blocks prostaglandins and prevents platelets from clumping together.",
    dose: "Pain/fever: 300mg–600mg every 4–6 hours. Blood thinning: 75mg–100mg once daily as prescribed.",
    precautions: "Never give to children under 16. Avoid with other blood thinners. Caution with asthma or stomach problems.",
    sideEffects: "Stomach irritation, increased bleeding risk, ringing in ears at high doses.",
    tip: "If you take aspirin daily for your heart, never stop suddenly without speaking to your doctor first."
  },
  metformin: {
    also: ["glucophage", "glycomet", "gluconorm"],
    uses: "First-line medicine for type 2 diabetes. Lowers blood sugar and helps with insulin sensitivity.",
    how: "Reduces glucose production in the liver and makes body cells more responsive to insulin.",
    dose: "Usually starts at 500mg once or twice daily with meals. Your doctor will adjust the dose.",
    precautions: "Take with food. Tell your doctor if you're having surgery or a scan with contrast dye. Avoid excessive alcohol.",
    sideEffects: "Nausea, diarrhea, stomach upset (usually improves after a few weeks). Long-term use can lower vitamin B12 levels.",
    tip: "Never stop metformin without your doctor's guidance."
  },
  omeprazole: {
    also: ["losec", "prilosec", "omez"],
    uses: "Reduces stomach acid. Treats heartburn, acid reflux, GERD, stomach ulcers.",
    how: "Blocks the proton pump — the enzyme responsible for producing stomach acid.",
    dose: "Usually 20mg once daily before breakfast. Your doctor may prescribe 40mg for more severe conditions.",
    precautions: "Long-term use can lower magnesium and vitamin B12 levels.",
    sideEffects: "Headache, nausea, diarrhea, stomach pain.",
    tip: "Take 30–60 minutes before your first meal for best effect."
  },
  pantoprazole: {
    also: ["protonix", "pantoloc", "pantosec"],
    uses: "Reduces stomach acid. Treats GERD, acid reflux, stomach and duodenal ulcers.",
    how: "Proton pump inhibitor — blocks acid production in the stomach lining.",
    dose: "Usually 40mg once daily before breakfast.",
    precautions: "Similar to omeprazole. Avoid long-term use without medical review.",
    sideEffects: "Headache, diarrhea, nausea, stomach pain.",
    tip: "Works best taken 30 minutes before eating."
  },
  amoxicillin: {
    also: ["amoxil", "trimox", "mox"],
    uses: "Antibiotic for bacterial infections — ear infections, throat infections, chest infections, urinary tract infections.",
    how: "Kills bacteria by breaking down their cell walls.",
    dose: "Adults: 250mg–500mg three times daily. Complete the full course even if you feel better.",
    precautions: "Tell your doctor if you are allergic to penicillin. Do not use for viral infections like cold or flu.",
    sideEffects: "Diarrhea, nausea, skin rash. Rare allergic reaction — stop and seek help if you develop hives or swelling.",
    tip: "Finishing the full antibiotic course is very important to prevent antibiotic resistance."
  },
  azithromycin: {
    also: ["zithromax", "azee", "azicip"],
    uses: "Antibiotic for respiratory infections, throat infections, skin infections.",
    how: "Stops bacteria from making proteins they need to survive.",
    dose: "Usually 500mg on day 1, then 250mg once daily for 4 more days.",
    precautions: "Tell your doctor about any heart conditions. Avoid antacids within 2 hours.",
    sideEffects: "Nausea, diarrhea, stomach pain, vomiting.",
    tip: "Can be taken with or without food. Complete the full course."
  },
  ciprofloxacin: {
    also: ["cipro", "ciplox", "cifran"],
    uses: "Antibiotic for urinary tract infections, diarrhea infections, lung infections, skin infections.",
    how: "Prevents bacteria from replicating by blocking their DNA-copying process.",
    dose: "250mg–750mg twice daily depending on the infection. Always as prescribed by a doctor.",
    precautions: "Avoid dairy and antacids within 2 hours. Can cause tendon damage — stop if you feel sudden tendon pain.",
    sideEffects: "Nausea, diarrhea, headache, dizziness. Rarely, tendon rupture.",
    tip: "Drink plenty of water while taking this medicine to protect your kidneys."
  },
  atorvastatin: {
    also: ["lipitor", "storvas", "atorva"],
    uses: "Lowers LDL (bad) cholesterol and reduces risk of heart attack and stroke.",
    how: "Blocks HMG-CoA reductase — the enzyme the liver uses to produce cholesterol.",
    dose: "Usually 10mg–80mg once daily. Dose set by your doctor.",
    precautions: "Avoid grapefruit juice. Report unexplained muscle pain or weakness to your doctor immediately.",
    sideEffects: "Muscle aches, headache, nausea. Rarely, serious muscle breakdown.",
    tip: "Usually taken in the evening since the liver produces more cholesterol at night."
  },
  amlodipine: {
    also: ["norvasc", "amlong", "amlip"],
    uses: "Treats high blood pressure and chest pain (angina).",
    how: "Calcium channel blocker — relaxes blood vessel walls so the heart doesn't have to work as hard.",
    dose: "Usually 5mg–10mg once daily.",
    precautions: "Do not stop suddenly. Tell your doctor about all medicines you take.",
    sideEffects: "Swollen ankles, flushing, headache, dizziness, fatigue.",
    tip: "Take at the same time every day. Swollen ankles is common — mention it at your next check-up."
  },
  losartan: {
    also: ["cozaar", "losacar", "repace"],
    uses: "Treats high blood pressure and protects kidneys in people with diabetes.",
    how: "ARB — blocks the hormone that tightens blood vessels.",
    dose: "Usually 25mg–100mg once daily.",
    precautions: "Avoid if pregnant. Monitor potassium levels.",
    sideEffects: "Dizziness, high potassium levels, fatigue, back pain.",
    tip: "Can take 3–6 weeks to see full blood pressure effect."
  },
  cetirizine: {
    also: ["zyrtec", "reactine", "cetzine"],
    uses: "Antihistamine for allergies, hay fever, hives, runny nose, and itching.",
    how: "Blocks histamine receptors, reducing allergy symptoms.",
    dose: "Adults: 10mg once daily.",
    precautions: "May cause mild drowsiness. Avoid alcohol.",
    sideEffects: "Drowsiness, dry mouth, headache.",
    tip: "Less sedating than older antihistamines. Safe for daily use during allergy season."
  },
  metoprolol: {
    also: ["lopressor", "toprol", "betaloc"],
    uses: "Treats high blood pressure, heart failure, angina, and irregular heartbeat.",
    how: "Beta-blocker — slows the heart rate and reduces the heart's workload.",
    dose: "Usually 25mg–200mg once or twice daily as prescribed.",
    precautions: "Never stop suddenly — can trigger heart attack. Tell your doctor if you have asthma or diabetes.",
    sideEffects: "Fatigue, cold hands and feet, dizziness, slow heart rate.",
    tip: "Always taper the dose with your doctor's guidance when stopping."
  },
  levothyroxine: {
    also: ["synthroid", "eltroxin", "thyronorm"],
    uses: "Treats hypothyroidism (underactive thyroid). Replaces the hormone the thyroid doesn't make enough of.",
    how: "Synthetic version of the thyroid hormone thyroxine (T4).",
    dose: "Highly individual — set by TSH blood tests. Usually 25–200 mcg once daily.",
    precautions: "Take on an empty stomach, 30–60 minutes before breakfast. Avoid calcium, iron, and antacids within 4 hours.",
    sideEffects: "At correct dose: minimal. If too high: rapid heartbeat, tremor, weight loss, anxiety.",
    tip: "Take at the same time every morning on an empty stomach. Water only — even coffee can reduce absorption."
  },
  sertraline: {
    also: ["zoloft", "lustral", "serta"],
    uses: "Treats depression, anxiety disorders, OCD, PTSD, and panic disorder.",
    how: "SSRI — increases serotonin activity in the brain.",
    dose: "Usually starts at 50mg once daily. May be increased to 100mg–200mg.",
    precautions: "Takes 4–6 weeks to show full effect. Do not stop suddenly.",
    sideEffects: "Nausea, insomnia, sexual side effects, dry mouth, diarrhea.",
    tip: "Give it time — many people feel slightly worse in week 1–2 before improving."
  },
  salbutamol: {
    also: ["albuterol", "ventolin", "asthalin"],
    uses: "Relieves bronchospasm in asthma and COPD. Used during asthma attacks.",
    how: "Relaxes the muscles in the airways, opening them up and making breathing easier.",
    dose: "1–2 puffs as needed. Up to 4 times daily for mild symptoms.",
    precautions: "If you need it more than 3 times per week, your asthma may not be well controlled.",
    sideEffects: "Tremor, rapid heartbeat, headache, nervousness.",
    tip: "This is your rescue inhaler — it works fast. Use it when you feel symptoms coming on."
  },
  insulin: {
    also: ["lantus", "novorapid", "humulin", "basaglar"],
    uses: "Controls blood sugar in type 1 diabetes and advanced type 2 diabetes.",
    how: "Replaces or supplements the body's own insulin.",
    dose: "Highly individual — set by a doctor based on blood sugar readings.",
    precautions: "Always check blood sugar before injecting. Carry fast-acting sugar in case of hypoglycaemia.",
    sideEffects: "Hypoglycaemia (low blood sugar) — shakiness, sweating, confusion, hunger.",
    tip: "Never skip insulin doses. If you feel shaky or sweaty, check your blood sugar immediately."
  },
  warfarin: {
    also: ["coumadin", "warf"],
    uses: "Blood thinner to prevent blood clots, stroke, and heart attack.",
    how: "Blocks vitamin K, which the body needs to make clotting factors.",
    dose: "Highly individual — set by regular INR blood tests. Never adjust yourself.",
    precautions: "Many foods and medicines interact with warfarin. Report any unusual bleeding immediately.",
    sideEffects: "Increased bleeding risk — bruises, nosebleeds, prolonged bleeding from cuts.",
    tip: "Carry a warfarin card with you at all times. Always inform any doctor or dentist that you take warfarin."
  },
  ondansetron: {
    also: ["zofran", "emeset", "ondem"],
    uses: "Prevents and treats nausea and vomiting.",
    how: "Blocks serotonin receptors that trigger the vomiting reflex.",
    dose: "Adults: 4mg–8mg as needed.",
    precautions: "Can affect heart rhythm at high doses.",
    sideEffects: "Headache, constipation, dizziness.",
    tip: "The dissolvable form dissolves on the tongue without water — very useful when vomiting."
  },
  prednisolone: {
    also: ["deltacortril", "omnacortil"],
    uses: "Reduces inflammation and suppresses the immune system. Used for allergies, asthma, autoimmune conditions.",
    how: "Corticosteroid — broadly reduces immune and inflammatory responses.",
    dose: "Highly variable — depends on the condition being treated. Always as prescribed.",
    precautions: "Do not stop suddenly after long courses — must taper. Raises blood sugar and blood pressure.",
    sideEffects: "Weight gain, mood changes, raised blood sugar, bone thinning, increased infection risk.",
    tip: "Short courses (3–7 days) are generally safe. Long-term use needs careful monitoring."
  },
  diclofenac: {
    also: ["voltaren", "voveran", "dicloran"],
    uses: "Pain relief and anti-inflammatory for arthritis, muscle pain, injuries, menstrual pain.",
    how: "NSAID — blocks prostaglandins that cause pain and inflammation.",
    dose: "50mg–75mg twice to three times daily with food. Gel: apply to affected area 3–4 times daily.",
    precautions: "Take with food. Avoid long-term use. Caution with kidney disease, heart disease.",
    sideEffects: "Stomach upset, heartburn. Long-term: kidney and heart risks.",
    tip: "The gel form (Voltaren) is very effective for joint pain and has far fewer side effects than the tablet."
  },
  iron: {
    also: ["ferrous sulphate", "ferosom", "ferrous fumarate", "haematinic"],
    uses: "Treats iron deficiency anaemia.",
    how: "Provides iron needed to make haemoglobin — the oxygen-carrying protein in red blood cells.",
    dose: "Usually 200mg (65mg elemental iron) once to three times daily.",
    precautions: "Take on an empty stomach for best absorption. Avoid tea, coffee, and calcium within 2 hours.",
    sideEffects: "Dark or black stools (normal), constipation, nausea, stomach cramps.",
    tip: "Take with vitamin C (orange juice) to improve absorption."
  },
  vitaminD: {
    also: ["cholecalciferol", "calcirol", "d3", "vitamin d3"],
    uses: "Treats and prevents vitamin D deficiency. Supports bone health, immunity, and mood.",
    how: "Vitamin D3 is the most effective form. The body converts it to its active hormone form.",
    dose: "Maintenance: 600–2000 IU daily. Deficiency correction: often 50,000 IU weekly for 8–12 weeks.",
    precautions: "Very high doses over long periods can cause toxicity.",
    sideEffects: "At normal doses: none. Overdose: nausea, weakness, kidney damage.",
    tip: "Deficiency is extremely common — especially in people with indoor lifestyles. A blood test confirms your level."
  },
  folicAcid: {
    also: ["folic acid", "folate", "folvite"],
    uses: "Prevents neural tube defects in pregnancy. Treats folate deficiency.",
    how: "B vitamin essential for cell division and DNA synthesis.",
    dose: "Prevention in pregnancy: 400 mcg daily. Treatment: 1–5mg daily.",
    precautions: "Essential before and during early pregnancy.",
    sideEffects: "Very safe at recommended doses.",
    tip: "If you're planning a pregnancy, start folic acid now — neural tube formation happens before most women know they're pregnant."
  },
};

// ─────────────────────────────────────────────
// DISEASE DATABASE
// ─────────────────────────────────────────────

const DISEASES = {
  diabetes: {
    what: "A condition where the body cannot properly regulate blood sugar (glucose) levels.",
    types: "Type 1: body makes no insulin. Type 2: body doesn't use insulin properly — most common. Gestational: during pregnancy.",
    symptoms: "Increased thirst, frequent urination, fatigue, blurred vision, slow-healing wounds, tingling in hands or feet.",
    management: "Healthy diet, regular exercise, weight management, blood sugar monitoring, and medicines or insulin as prescribed.",
    lifestyle: "Limit refined carbs and sugary foods. Eat more fibre. A 10-minute walk after meals helps reduce blood sugar spikes.",
    warning: "Uncontrolled diabetes can damage kidneys, eyes, nerves, and blood vessels over time."
  },
  hypertension: {
    what: "High blood pressure — the force of blood against artery walls is consistently too high.",
    symptoms: "Often has NO symptoms — which is why it's called the silent killer. Severe cases may cause headaches, dizziness, nosebleeds.",
    management: "Reduce salt intake, exercise regularly, maintain a healthy weight, limit alcohol, manage stress, take prescribed medicines.",
    lifestyle: "Target less than 5g of salt per day. The DASH diet is highly effective. Avoid smoking.",
    warning: "Uncontrolled high blood pressure is the leading cause of stroke, heart attack, heart failure, and kidney disease."
  },
  asthma: {
    what: "A chronic condition where the airways become inflamed and narrowed, making it hard to breathe.",
    symptoms: "Wheezing, shortness of breath, chest tightness, persistent cough — especially at night or early morning.",
    management: "Avoid triggers, use preventer inhaler daily, use reliever inhaler for symptoms, have a written asthma action plan.",
    lifestyle: "Identify and avoid your triggers. Warm up slowly before exercise. Don't smoke.",
    warning: "A severe asthma attack is a medical emergency. If your reliever inhaler isn't helping after 10 puffs, call emergency services."
  },
  "heart disease": {
    what: "Coronary artery disease — when arteries supplying the heart become narrowed by fatty deposits.",
    symptoms: "Chest pain or tightness, shortness of breath, fatigue, swollen ankles, irregular heartbeat, pain in arm or jaw.",
    management: "Healthy diet, regular exercise, quitting smoking, controlling blood pressure and cholesterol, taking prescribed medicines.",
    lifestyle: "The Mediterranean diet is well-supported for heart health. Aim for 150 minutes of moderate activity per week.",
    warning: "Chest pain spreading to the arm or jaw, sudden sweating, nausea, and shortness of breath can signal a heart attack. Call emergency services immediately."
  },
  stroke: {
    what: "A medical emergency where blood supply to part of the brain is suddenly cut off.",
    symptoms: "FAST: Face drooping, Arm weakness, Speech slurred, Time to call emergency services. Also: sudden severe headache, vision loss.",
    management: "Emergency treatment only. After: rehabilitation, medicines to prevent recurrence.",
    lifestyle: "Prevent recurrence: control blood pressure, quit smoking, limit alcohol, exercise, healthy diet.",
    warning: "Every minute of a stroke destroys brain cells. Never wait to see if symptoms improve. Call emergency services immediately."
  },
  anemia: {
    what: "Not enough healthy red blood cells to carry adequate oxygen around the body.",
    symptoms: "Fatigue, weakness, pale skin, shortness of breath, dizziness, cold hands and feet, brittle nails.",
    management: "Depends on the cause. Iron deficiency: iron-rich foods and supplements. B12 deficiency: B12 injections or supplements.",
    lifestyle: "Eat iron-rich foods with vitamin C to boost absorption. Avoid tea or coffee with meals.",
    warning: "Severe anaemia needs urgent medical attention. Don't self-treat without knowing the type."
  },
  thyroid: {
    what: "The thyroid gland controls metabolism. Hypothyroidism: not enough hormone. Hyperthyroidism: too much.",
    symptoms: "Hypothyroid: fatigue, weight gain, feeling cold, constipation, dry skin. Hyperthyroid: weight loss, rapid heartbeat, sweating, anxiety.",
    management: "Diagnosed with blood tests. Hypothyroidism: daily levothyroxine. Hyperthyroidism: antithyroid medicines.",
    lifestyle: "Take thyroid medication consistently at the same time each day.",
    warning: "Thyroid problems are very common and often missed. Unexplained fatigue, weight changes, or mood changes — ask your doctor to check your thyroid."
  },
  anxiety: {
    what: "Persistent, excessive worry or fear that interferes with daily life.",
    symptoms: "Persistent worry, restlessness, racing heart, sweating, trembling, difficulty concentrating, sleep problems.",
    management: "CBT is the most effective treatment. Lifestyle changes, mindfulness, breathing techniques, and sometimes medication.",
    lifestyle: "Regular exercise significantly reduces anxiety. Limit caffeine. Consistent sleep. Social connection.",
    warning: "If anxiety is affecting your quality of life, please speak to a healthcare professional. Anxiety is treatable."
  },
  depression: {
    what: "A persistent low mood affecting how you feel, think, and function day to day. A real illness, not a weakness.",
    symptoms: "Persistent sadness, loss of interest in things you enjoyed, changes in appetite or weight, fatigue, feelings of worthlessness.",
    management: "CBT, other talking therapies, antidepressant medicines, lifestyle changes. Often a combination works best.",
    lifestyle: "Regular physical activity has strong evidence for reducing depression. Social connection and consistent sleep both help.",
    warning: "If you're having thoughts of harming yourself, please reach out now. You are not alone."
  },
  copd: {
    what: "Chronic Obstructive Pulmonary Disease — a progressive lung disease that makes it harder to breathe over time.",
    symptoms: "Persistent cough, increased mucus production, breathlessness with activity, wheezing, frequent chest infections.",
    management: "Quitting smoking is the single most important step. Inhalers, pulmonary rehabilitation.",
    lifestyle: "Avoid smoke and air pollution. Breathing exercises. Stay active within your limits. Annual flu vaccine.",
    warning: "COPD is not curable but it is manageable. Catching it early and quitting smoking slows progression significantly."
  },
  arthritis: {
    what: "Inflammation of one or more joints. Osteoarthritis (wear-and-tear) is most common. Rheumatoid is autoimmune.",
    symptoms: "Joint pain, stiffness (especially morning), swelling, reduced range of motion, warmth around joints.",
    management: "Osteoarthritis: pain relief, physiotherapy, exercise, weight management. Rheumatoid: DMARDs and biological medicines.",
    lifestyle: "Low-impact exercise (swimming, cycling, walking) is very beneficial. Weight management reduces joint stress.",
    warning: "Early treatment of rheumatoid arthritis prevents joint damage. Don't accept joint pain as inevitable."
  },
  migraine: {
    what: "A neurological condition causing intense, often one-sided headaches with nausea and sensitivity to light and sound.",
    symptoms: "Throbbing head pain, nausea, vomiting, extreme sensitivity to light and sound. Some people have visual aura before the headache.",
    management: "Acute: pain relievers, rest in dark quiet room. Prevention: identifying triggers, daily preventative medicines.",
    lifestyle: "Common triggers: stress, irregular sleep, skipped meals, dehydration, hormonal changes, certain foods.",
    warning: "A sudden, severe thunderclap headache is a brain emergency — seek immediate medical attention."
  },
  pcod: {
    what: "PCOS — a hormonal disorder affecting women of reproductive age. Very common but often undiagnosed.",
    symptoms: "Irregular or missed periods, excess facial or body hair, acne, weight gain, thinning hair, difficulty getting pregnant.",
    management: "Lifestyle changes often improve symptoms significantly. Medicines for period regulation, hair growth, fertility as needed.",
    lifestyle: "Even 5–10% weight loss can significantly improve PCOS symptoms. Low glycaemic diet and regular exercise are highly effective.",
    warning: "PCOS increases risk of type 2 diabetes, heart disease, and endometrial cancer. Regular monitoring is important."
  },
  ibs: {
    what: "Irritable Bowel Syndrome — a common gut condition causing recurrent abdominal pain and changes in bowel habits.",
    symptoms: "Stomach cramps, bloating, excess wind, diarrhoea, constipation, or alternating between both.",
    management: "Identify and avoid trigger foods, manage stress, regular exercise. Low-FODMAP diet is helpful for many.",
    lifestyle: "Common triggers: wheat, dairy, onions, garlic, caffeine, alcohol, stress. A food diary helps identify yours.",
    warning: "See a doctor if you notice blood in stools, unexplained weight loss, or if symptoms start after age 50."
  },
  gerd: {
    what: "Gastroesophageal Reflux Disease — stomach acid regularly flows back into the oesophagus.",
    symptoms: "Heartburn, acid taste in the mouth, regurgitation, difficulty swallowing, persistent cough, sore throat.",
    management: "Lifestyle changes, antacids, H2 blockers, proton pump inhibitors.",
    lifestyle: "Avoid triggers: spicy food, fatty food, coffee, alcohol. Eat smaller meals. Don't lie down for 3 hours after eating.",
    warning: "Untreated chronic GERD can lead to Barrett's oesophagus, a precancerous condition."
  },
  uti: {
    what: "Urinary Tract Infection — bacterial infection of the bladder, urethra, or kidneys. Much more common in women.",
    symptoms: "Burning during urination, frequent urge to urinate, cloudy urine. Kidney infection: fever, back pain, nausea.",
    management: "Antibiotics prescribed by a doctor. Drink plenty of water.",
    lifestyle: "Stay well hydrated. Urinate after sex. Wipe front to back.",
    warning: "If you have a UTI with fever, back pain, or vomiting — this may be a kidney infection and needs urgent treatment."
  },
  dengue: {
    what: "A mosquito-borne viral infection very common in tropical regions. Caused by the Aedes mosquito.",
    symptoms: "Sudden high fever, severe headache, pain behind the eyes, muscle and joint pain, nausea, skin rash.",
    management: "Rest, hydration, paracetamol for fever. Avoid ibuprofen and aspirin — they increase bleeding risk.",
    lifestyle: "Prevent mosquito bites: repellent, long sleeves, eliminate standing water near your home.",
    warning: "See a doctor immediately if you have dengue with severe abdominal pain, persistent vomiting, or bleeding."
  },
  covid: {
    what: "COVID-19 is a respiratory illness caused by the SARS-CoV-2 virus.",
    symptoms: "Fever, cough, shortness of breath, fatigue, loss of taste or smell, sore throat, body aches.",
    management: "Most cases: rest, hydration, paracetamol. Serious cases: hospital care, oxygen.",
    lifestyle: "Stay up to date with COVID vaccinations. Good ventilation, hand hygiene.",
    warning: "Seek urgent care if you have difficulty breathing, persistent chest pain, confusion, or lips turning blue."
  },
};

// ─────────────────────────────────────────────
// SYMPTOMS DATABASE
// ─────────────────────────────────────────────

const SYMPTOMS = {
  headache: "Headaches are very common and usually not serious. The most common causes are dehydration, tension from stress or poor posture, eye strain, poor sleep, hunger, and caffeine withdrawal. Start with a glass of water, rest, and try paracetamol or ibuprofen if needed. See a doctor if headaches are frequent, very severe, or come with vision changes, stiff neck, or confusion.",
  fatigue: "Persistent fatigue is one of the most common health complaints. Common causes include poor sleep, anaemia (especially iron deficiency), low thyroid function, vitamin D or B12 deficiency, dehydration, stress, anxiety, and depression. If fatigue has lasted more than 2 weeks and doesn't improve with rest, a blood test checking iron, thyroid, vitamin D, and B12 is a good starting point.",
  "stomach pain": "Stomach pain has many causes. Mild pain with bloating is often diet-related or stress-related. Severe pain, pain with fever, blood in stools, or pain that doesn't go away needs medical attention. Pain in the upper right (liver/gallbladder) or lower right (appendix) should be checked promptly.",
  nausea: "Nausea is commonly caused by viral infection, food poisoning, motion sickness, stress, pregnancy, or medicines. Rest, sip clear fluids, and eat plain foods when you can. Ginger tea can help. See a doctor if nausea is severe, lasts more than 2 days, comes with high fever, or you can't keep fluids down.",
  "back pain": "Most back pain is muscular and improves within a few weeks with gentle movement, heat, and pain relief. Avoid prolonged bed rest — gentle walking helps. See a doctor if pain radiates down the leg, comes with numbness, or you have bladder or bowel problems.",
  dizziness: "Dizziness can be caused by dehydration, getting up too quickly, low blood sugar, inner ear problems, or anaemia. Sit or lie down when it hits. Drink water. If frequent, severe, or comes with chest pain or fainting — seek medical care.",
  "sore throat": "Most sore throats are viral and resolve in 5–7 days. Gargle with warm salt water, drink warm fluids. See a doctor if the throat is very red with white patches, swallowing is very difficult, or symptoms last more than a week.",
  cough: "A short-term cough after a cold is normal and usually clears within 3 weeks. Stay hydrated, try honey and lemon in warm water. See a doctor if cough lasts more than 3 weeks, you cough up blood, or have fever and shortness of breath.",
  fever: "Fever is a sign the immune system is fighting infection. Mild fever (under 38.5°C) can be managed with rest and fluids. Paracetamol reduces fever. Seek care for fever above 39.5°C, fever lasting more than 3 days, or fever with rash, stiff neck, or confusion.",
  "chest pain": "Chest pain always deserves attention. Call emergency services immediately if chest pain is crushing or squeezing, spreads to the arm or jaw, or comes with sweating or shortness of breath — these are heart attack signs.",
  palpitation: "Heart palpitations are often caused by anxiety, stress, caffeine, or tiredness — usually harmless. However, palpitations with chest pain, fainting, or shortness of breath need medical evaluation.",
  constipation: "Constipation is very common. Increase fibre, drink more water, and be physically active. Lactulose can help short-term. See a doctor if constipation is new, persistent, or comes with blood in stools.",
  insomnia: "Difficulty sleeping affects many people. Good sleep hygiene helps: consistent sleep/wake times, dark cool room, no screens 60 minutes before bed, avoid caffeine after 2pm. If insomnia persists for more than 3 weeks, CBT for insomnia (CBT-I) is the most effective treatment.",
  rash: "Skin rashes have many causes — allergies, eczema, infections, heat rash. A rash that doesn't fade when pressed (the glass test) needs emergency evaluation — this can indicate meningitis.",
  "weight loss": "Unintentional weight loss (more than 5% in 6–12 months without trying) should always be investigated. It can be caused by diabetes, thyroid overactivity, depression, or digestive conditions.",
  "hair loss": "Hair loss can be caused by iron deficiency, thyroid problems, PCOS, stress, or nutritional deficiencies. A blood test can identify the most common medical causes.",
  shortness: "Sudden or unexplained shortness of breath needs prompt medical attention. If you're struggling to breathe or feel lips or fingertips going blue — call emergency services immediately.",
};

// ─────────────────────────────────────────────
// FIRST AID DATABASE
// ─────────────────────────────────────────────

const FIRST_AID = {
  burns: {
    steps: [
      "Cool the burn immediately with cool (not ice cold) running water for at least 20 minutes.",
      "Remove jewellery or clothing near the burn — but not if stuck to the skin.",
      "Cover loosely with cling film or a clean non-fluffy material.",
      "Do not apply butter, toothpaste, or ice.",
      "Do not burst blisters.",
      "Give paracetamol or ibuprofen for pain.",
    ],
    emergency: "Seek emergency care for: burns larger than your palm, burns on face/hands/feet, burns in children, burns from chemicals or electricity.",
  },
  choking: {
    steps: [
      "If the person can cough — encourage them to keep coughing.",
      "Give up to 5 firm back blows between the shoulder blades with the heel of your hand.",
      "If that doesn't work: give up to 5 abdominal thrusts (Heimlich manoeuvre) — stand behind them, make a fist above the navel, pull sharply inward and upward.",
      "Alternate 5 back blows and 5 abdominal thrusts.",
      "Call emergency services if the object doesn't dislodge.",
    ],
    emergency: "If the person loses consciousness, call emergency services and begin CPR.",
  },
  cpr: {
    steps: [
      "Check the scene is safe.",
      "Check response — tap shoulders and shout 'Are you okay?'",
      "Call emergency services or ask someone to call.",
      "Open the airway — tilt the head back and lift the chin.",
      "Check for normal breathing for no more than 10 seconds.",
      "If not breathing normally: place heel of hand in the centre of the chest, push down 5–6cm at 100–120 compressions per minute.",
      "After every 30 compressions give 2 rescue breaths if trained. If not trained, do hands-only CPR.",
      "Continue until emergency services arrive.",
    ],
    emergency: "CPR doubles or triples survival chances. Always call emergency services first — they can guide you through CPR by phone.",
  },
  bleeding: {
    steps: [
      "Apply firm, continuous direct pressure with a clean cloth or bandage.",
      "Keep pressure on for at least 10 minutes without lifting to check.",
      "If blood soaks through, add more material on top — do not remove the first layer.",
      "Elevate the injured area above heart level if possible.",
      "Once bleeding slows, bandage firmly.",
    ],
    emergency: "Call emergency services for: bleeding that won't stop, very deep wounds, signs of shock (pale, cold, sweaty skin, rapid breathing, confusion).",
  },
  "heart attack": {
    steps: [
      "Call emergency services immediately — do not drive yourself.",
      "Help the person sit or lie in the most comfortable position.",
      "Loosen any tight clothing.",
      "If not allergic and available: give 300mg aspirin to chew slowly.",
      "Stay calm and reassure them.",
      "Be ready to perform CPR if they lose consciousness.",
    ],
    signs: "Crushing chest pain, pain spreading to the arm or jaw, shortness of breath, sweating, nausea, dizziness.",
    emergency: "Every minute without treatment means more heart muscle damage. Call for help immediately.",
  },
  stroke: {
    steps: [
      "Call emergency services immediately.",
      "Note the exact time symptoms started.",
      "Keep the person calm. Do not give food or water.",
      "If unconscious but breathing, place in the recovery position.",
    ],
    signs: "FAST: Face drooping, Arm weakness, Speech slurred, Time to call emergency services.",
    emergency: "Stroke treatment must happen within hours. Never wait.",
  },
  allergicreaction: {
    steps: [
      "Call emergency services immediately for a severe reaction.",
      "If the person has an EpiPen — use it now, in the outer thigh.",
      "Help them sit upright if breathing is difficult.",
      "A second EpiPen can be given after 5 minutes if no improvement.",
    ],
    signs: "Mild: hives, itching. Severe (anaphylaxis): swelling of throat, difficulty breathing, rapid heartbeat, loss of consciousness.",
    emergency: "Anaphylaxis is life-threatening. Adrenaline is the only effective treatment.",
  },
  fracture: {
    steps: [
      "Do not try to realign or straighten the bone.",
      "Immobilise the injured area in the position found.",
      "Apply a cold pack wrapped in cloth to reduce pain and swelling.",
      "Cover any open wounds with a clean bandage.",
      "Seek medical attention.",
    ],
    emergency: "Call emergency services for: open fractures, suspected spinal injury, fractures with numbness or loss of circulation.",
  },
  poisoning: {
    steps: [
      "Call your local Poison Control Centre or emergency services immediately.",
      "Do not induce vomiting unless specifically told to by Poison Control.",
      "Keep the container to tell the doctor exactly what was taken.",
      "If a chemical is on the skin or eyes: flush with large amounts of water for at least 20 minutes.",
    ],
    emergency: "Never delay calling for help with suspected poisoning. Time matters enormously.",
  },
};

// ─────────────────────────────────────────────
// NUTRITION & WELLNESS
// ─────────────────────────────────────────────

const NUTRITION_VITAMINS = {
  "vitamin d": "Made from sunlight, also in oily fish. Essential for bones, immunity, and mood. Deficiency is extremely common. Check your levels.",
  "vitamin c": "In citrus fruits, peppers, broccoli, kiwi. Vital for immunity and iron absorption.",
  "vitamin b12": "Only in animal products. Vegans MUST supplement. Essential for nerves and red blood cells.",
  "vitamin a": "In liver, eggs, dairy, and orange/yellow vegetables. Essential for vision and immunity.",
  iron: "In red meat, spinach, lentils. Eat with vitamin C to boost absorption. Avoid tea and coffee within 2 hours.",
  calcium: "In dairy, leafy greens, sardines. Essential for bones. Pair with vitamin D.",
  magnesium: "In nuts, seeds, whole grains, leafy greens, dark chocolate. Supports sleep, muscle relaxation, and blood sugar control.",
  zinc: "In meat, shellfish, seeds, legumes. Important for immunity and wound healing.",
  omega3: "In oily fish, flaxseeds, walnuts. Anti-inflammatory. Supports heart and brain health.",
};

const WELLNESS = {
  stress: "Stress is normal but chronic stress damages health. Regular physical activity, diaphragmatic breathing, mindfulness, social connection, and clear work-life boundaries all help. If stress feels unmanageable, speaking to a therapist is a sign of strength.",
  sleep: "Adults need 7–9 hours. Tips: consistent sleep and wake times, cool dark quiet room, no screens 30–60 minutes before bed, no caffeine after 2pm, avoid alcohol — it fragments sleep.",
  exercise: "WHO recommends 150–300 minutes of moderate activity per week plus muscle strengthening twice weekly. Even 10 minutes of walking counts and builds the habit.",
  mindfulness: "Mindfulness has strong evidence for reducing anxiety, depression, and stress. Even 5–10 minutes daily of mindful breathing produces measurable brain changes over weeks.",
};

// ─────────────────────────────────────────────
// CONVERSATION MEMORY
// ─────────────────────────────────────────────

const conversationContext = {
  history: [],
  lastTopic: null,
  lastMedicine: null,
  lastDisease: null,
  lastSymptom: null,
  turnCount: 0,
};

export function addToContext(role, text, topic = null) {
  conversationContext.history.push({ role, text, topic, time: Date.now() });
  if (conversationContext.history.length > 8) conversationContext.history.shift();
  if (topic) conversationContext.lastTopic = topic;
  conversationContext.turnCount += 1;
}

export function clearContext() {
  conversationContext.history = [];
  conversationContext.lastTopic = null;
  conversationContext.lastMedicine = null;
  conversationContext.lastDisease = null;
  conversationContext.lastSymptom = null;
  conversationContext.turnCount = 0;
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

function lower(text) { return String(text).toLowerCase().trim(); }

function detect(text, keywords) {
  const t = lower(text);
  return keywords.some((kw) => t.includes(kw));
}

export function detectMedicine(text) {
  const t = lower(text);
  for (const [name, data] of Object.entries(MEDICINES)) {
    if (t.includes(name) || (data.also || []).some((alt) => t.includes(alt.toLowerCase()))) {
      return { name, data };
    }
  }
  return null;
}

export function detectDisease(text) {
  const t = lower(text);
  const aliases = {
    "blood pressure": "hypertension", "high bp": "hypertension", "bp": "hypertension",
    "sugar": "diabetes", "blood sugar": "diabetes", "diabetic": "diabetes",
    "thyroid": "thyroid", "hypothyroid": "thyroid", "hyperthyroid": "thyroid",
    "pcos": "pcod", "polycystic": "pcod",
    "acid reflux": "gerd", "heartburn": "gerd", "reflux": "gerd",
    "urine infection": "uti", "urinary infection": "uti", "bladder infection": "uti",
    "joint pain": "arthritis", "knee pain": "arthritis",
    "bowel": "ibs", "irritable bowel": "ibs",
  };
  for (const [alias, target] of Object.entries(aliases)) {
    if (t.includes(alias) && DISEASES[target]) return { name: target, data: DISEASES[target] };
  }
  for (const [name, data] of Object.entries(DISEASES)) {
    if (t.includes(name)) return { name, data };
  }
  return null;
}

export function detectSymptom(text) {
  const t = lower(text);
  const aliases = {
    "breathless": "shortness", "cant breathe": "shortness", "short of breath": "shortness",
    "heart racing": "palpitation", "heart pounding": "palpitation",
    "tired": "fatigue", "exhausted": "fatigue", "no energy": "fatigue",
    "dizzy": "dizziness", "vertigo": "dizziness",
    "cant sleep": "insomnia", "trouble sleeping": "insomnia",
    "tummy ache": "stomach pain", "stomach ache": "stomach pain", "abdominal pain": "stomach pain",
  };
  for (const [phrase, symptom] of Object.entries(aliases)) {
    if (t.includes(phrase) && SYMPTOMS[symptom]) return { symptom, response: SYMPTOMS[symptom] };
  }
  for (const [symptom, response] of Object.entries(SYMPTOMS)) {
    if (t.includes(symptom)) return { symptom, response };
  }
  return null;
}

function isEmergency(text) {
  const keywords = [
    "chest pain", "chest tightness", "heart attack", "cant breathe", "cannot breathe",
    "stroke", "face drooping", "arm weakness", "sudden severe headache",
    "unconscious", "not breathing", "stopped breathing", "overdose",
    "severe bleeding", "anaphylaxis", "severe allergic reaction", "throat closing",
    "seizure", "fit", "convulsion", "severe burn", "choking", "baby not breathing",
    "suicide", "self harm", "kill myself", "end my life", "want to die",
  ];
  return keywords.some((kw) => lower(text).includes(kw));
}

function isMentalHealthCrisis(text) {
  return ["suicide", "self harm", "kill myself", "end my life", "want to die", "dont want to live", "better off dead"].some((kw) => lower(text).includes(kw));
}

// ─────────────────────────────────────────────
// RESPONSE BUILDERS
// ─────────────────────────────────────────────

function medicineResponse(name, data) {
  return [
    `💊 **${name.charAt(0).toUpperCase() + name.slice(1)}**`,
    data.also ? `*Also known as: ${data.also.join(", ")}*` : "",
    ``,
    `**What it's used for:** ${data.uses}`,
    ``,
    `**How it works:** ${data.how}`,
    ``,
    `**Typical dose:** ${data.dose}`,
    ``,
    `**Important precautions:** ${data.precautions}`,
    ``,
    `**Possible side effects:** ${data.sideEffects}`,
    ``,
    `💡 **Tip:** ${data.tip}`,
    ``,
    `⚕️ *${MEDICAL_DISCLAIMER}*`,
  ].filter(Boolean).join("\n");
}

function diseaseResponse(name, data) {
  return [
    `🩺 **${name.charAt(0).toUpperCase() + name.slice(1)}**`,
    ``,
    `**What it is:** ${data.what}`,
    data.types ? `\n**Types:** ${data.types}` : "",
    ``,
    `**Common symptoms:** ${data.symptoms}`,
    ``,
    `**How it's managed:** ${data.management}`,
    ``,
    `**Lifestyle and self-care:** ${data.lifestyle}`,
    ``,
    `⚠️ ${data.warning}`,
    ``,
    `⚕️ *${MEDICAL_DISCLAIMER}*`,
  ].filter(Boolean).join("\n");
}

function firstAidResponse(name, data) {
  const steps = (data.steps || []).map((s, i) => `${i + 1}. ${s}`).join("\n");
  const displayName = name === "allergicreaction" ? "Allergic reaction" : name.charAt(0).toUpperCase() + name.slice(1);
  return [
    `🚨 **First aid: ${displayName}**`,
    data.signs ? `\n**Signs to look for:** ${data.signs}` : "",
    ``,
    `**What to do:**`,
    steps,
    ``,
    `🆘 **${data.emergency || "Call emergency services for serious situations."}**`,
    ``,
    `⚕️ *${MEDICAL_DISCLAIMER}*`,
  ].filter(Boolean).join("\n");
}

function emergencyResponse(text) {
  if (isMentalHealthCrisis(text)) {
    return [
      `💚 **I hear you, and I'm genuinely glad you reached out.**`,
      ``,
      `What you're feeling is real and it matters. You don't have to carry this alone.`,
      ``,
      `Please reach out to someone who can help right now:`,
      ``,
      `• **iCall (India):** 9152987821`,
      `• **Vandrevala Foundation (India):** 1860-2662-345 (24/7)`,
      `• **Crisis Text Line (US):** Text HOME to 741741`,
      `• **Samaritans (UK/Ireland):** 116 123 (free, 24/7)`,
      ``,
      `If you are in immediate danger, please call **112** right now.`,
      ``,
      `I'm here to talk if you want to share more. 💚`,
    ].join("\n");
  }
  return [
    `🚨 **This sounds like a medical emergency.**`,
    ``,
    `**Please call emergency services immediately:**`,
    ``,
    `• 🇮🇳 **India:** 112 | 102 (ambulance)`,
    `• 🇺🇸 **US/Canada:** 911`,
    `• 🇬🇧 **UK:** 999`,
    `• 🌍 **Europe:** 112`,
    ``,
    `**Do not wait. Call now.**`,
    ``,
    `⚕️ *HealMate cannot provide emergency medical care.*`,
  ].join("\n");
}

function personalHealthResponse(entry, goals) {
  const { username } = getSession();
  const parts = [`Here's how your day is looking, ${username}:\n`];

  const waterLeft = Math.max(0, goals.water_goal - entry.water);
  if (entry.water >= goals.water_goal) {
    parts.push(`💧 **Water:** You've hit your hydration goal today. Brilliant.`);
  } else if (entry.water > 0) {
    parts.push(`💧 **Water:** ${entry.water} ml logged. ${waterLeft} ml to go to reach your ${goals.water_goal} ml goal.`);
  } else {
    parts.push(`💧 **Water:** Nothing logged yet. Start with a glass right now.`);
  }

  if (entry.sleep >= goals.sleep_goal) {
    parts.push(`🌙 **Sleep:** ${entry.sleep} hours — you met your goal. Well done.`);
  } else if (entry.sleep > 0) {
    parts.push(`🌙 **Sleep:** ${entry.sleep} hours logged. Your goal is ${goals.sleep_goal} hours.`);
  } else {
    parts.push(`🌙 **Sleep:** No sleep logged yet. Log last night's sleep in the dashboard.`);
  }

  const stepsLeft = Math.max(0, goals.steps_goal - entry.steps);
  if (entry.steps >= goals.steps_goal) {
    parts.push(`🏃 **Steps:** You've hit your ${goals.steps_goal.toLocaleString()} step goal. Great work.`);
  } else if (entry.steps > 0) {
    parts.push(`🏃 **Steps:** ${entry.steps.toLocaleString()} steps so far. ${stepsLeft.toLocaleString()} more to reach your goal.`);
  } else {
    parts.push(`🏃 **Steps:** No steps logged yet today.`);
  }

  parts.push(`\n⚕️ *${MEDICAL_DISCLAIMER}*`);
  return parts.join("\n");
}

function fallbackResponse() {
  const { username } = getSession();
  return [
    `Hi ${username} 💚 I'm Mate — your HealMate health companion. Here's what I can help you with:\n`,
    `• **Medicines** — "What is metformin?" or "Tell me about ibuprofen"`,
    `• **Health conditions** — "Explain diabetes" or "Tell me about hypertension"`,
    `• **Symptoms** — "I have a headache" or "I feel very tired"`,
    `• **First aid** — "What do I do for a burn?" or "How to help someone choking?"`,
    `• **Nutrition** — "How much protein do I need?" or "Tell me about vitamin D"`,
    `• **Sleep** — "How can I sleep better?"`,
    `• **Mental health** — "I've been feeling anxious lately"`,
    `• **My health today** — "How am I doing today?"`,
    `• **Medical reports** — "Help me understand my blood test"`,
    ``,
    `Just ask naturally — I'm here to help. 💚`,
    ``,
    `⚕️ *${MEDICAL_DISCLAIMER}*`,
  ].join("\n");
}

// ─────────────────────────────────────────────
// FOLLOW-UP QUESTION ENGINE
// ─────────────────────────────────────────────

function getFollowUp(topic) {
  const turn = conversationContext.turnCount;
  if (turn > 0 && turn % 3 !== 0) return null;

  const followUps = {
    medicine: [
      "Would you like to know about any possible interactions with other medicines?",
      "Is there a specific aspect — dose, precautions, or side effects — you'd like me to go into more detail on?",
    ],
    disease: [
      "Would you like me to explain what medicines are commonly used to manage this condition?",
      "Is there a specific aspect you'd like to understand better — symptoms, causes, or lifestyle changes?",
    ],
    symptom: [
      "How long have you been experiencing this? That can help me give you more relevant information.",
      "Do you have any other symptoms alongside this one?",
    ],
    sleep: [
      "Is the problem falling asleep, staying asleep, or waking up too early? Each has slightly different solutions.",
    ],
    mental_health: [
      "How long have you been feeling this way — and is it getting better, worse, or staying the same?",
    ],
    general: [
      "Is there anything specific about your health you'd like to focus on today?",
    ],
  };

  const options = followUps[topic] || followUps.general;
  return options[turn % options.length];
}

// ─────────────────────────────────────────────
// PERSONALITY LAYER
// ─────────────────────────────────────────────

function applyPersonality(response, topic, prompt) {
  const t = lower(prompt);

  let opener = "";
  if (detect(t, ["worried", "scared", "frightened", "anxious about", "concerned"])) {
    opener = "I completely understand your concern — let me help you make sense of this.\n\n";
  } else if (detect(t, ["pain", "hurt", "suffering", "awful", "terrible"])) {
    opener = "I'm sorry you're going through this — that sounds really uncomfortable. Here's what I can tell you:\n\n";
  } else if (detect(t, ["confused", "don't understand", "not sure", "what does", "explain"])) {
    opener = "Of course — let me break this down in simple terms.\n\n";
  }

  const followUp = getFollowUp(topic);
  const followUpText = followUp ? `\n\n---\n💬 *${followUp}*` : "";

  return opener + response + followUpText;
}

// ─────────────────────────────────────────────
// BASE AI RESPONSE
// ─────────────────────────────────────────────

export function mateAIResponse(prompt) {
  const entry = getDayEntry();
  const goals = getGoals();
  const t = lower(prompt);

  if (isEmergency(t)) return emergencyResponse(t);

  if (detect(t, ["how am i", "my health", "today's progress", "my progress", "my score", "how did i do", "my day", "health today"])) {
    return personalHealthResponse(entry, goals);
  }

  if (detect(t, ["hello", "hi ", "hey", "good morning", "good afternoon", "good evening", "how are you", "what can you do", "who are you"])) {
    return `Hi there! 💚 I'm Mate — your personal health companion. I can help you understand medicines, health conditions, symptoms, first aid, nutrition, sleep, mental health, and your daily health progress.\n\nJust ask me anything naturally — what's on your mind today?`;
  }

  if (detect(t, ["thank you", "thanks", "thank u", "thankyou", "helpful", "that helped"])) {
    return `You're very welcome! 💚 Looking after your health is one of the best things you can do — and asking questions is a big part of that. I'm always here if you need me.`;
  }

  const med = detectMedicine(t);
  if (med) {
    conversationContext.lastMedicine = med.name;
    return medicineResponse(med.name, med.data);
  }

  if (detect(t, ["medicine", "medication", "tablet", "pill", "drug", "capsule", "dose", "dosage", "side effect"])) {
    return `💊 I can explain many medicines in detail — uses, how they work, dose, precautions, and side effects.\n\nJust tell me the name of the medicine. For example: "What is metformin?" or "Tell me about ibuprofen."\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
  }

  const disease = detectDisease(t);
  if (disease) {
    conversationContext.lastDisease = disease.name;
    return diseaseResponse(disease.name, disease.data);
  }

  const firstAidDetect = (() => {
    const aliases = {
      "burnt": "burns", "burn": "burns", "scald": "burns",
      "choking": "choking", "choked": "choking",
      "cpr": "cpr", "resuscitation": "cpr",
      "bleeding": "bleeding", "cut": "bleeding", "wound": "bleeding",
      "heart attack": "heart attack", "cardiac arrest": "heart attack",
      "stroke": "stroke",
      "allergic reaction": "allergicreaction", "anaphylaxis": "allergicreaction", "epipen": "allergicreaction",
      "fracture": "fracture", "broken bone": "fracture",
      "poison": "poisoning", "overdose": "poisoning",
    };
    for (const [phrase, key] of Object.entries(aliases)) {
      if (t.includes(phrase) && FIRST_AID[key]) return { name: key, data: FIRST_AID[key] };
    }
    return null;
  })();

  if (firstAidDetect) return firstAidResponse(firstAidDetect.name, firstAidDetect.data);

  const symptomResult = detectSymptom(t);
  if (symptomResult) {
    conversationContext.lastSymptom = symptomResult.symptom;
    return `🩺 **${symptomResult.symptom.charAt(0).toUpperCase() + symptomResult.symptom.slice(1)}**\n\n${symptomResult.response}\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
  }

  if (detect(t, ["i have", "i feel", "i've been", "i am feeling", "i'm feeling", "symptoms", "pain", "ache", "hurt", "sick", "unwell", "not well"])) {
    return `🩺 I want to help you understand what you're experiencing.\n\nCould you tell me a bit more?\n\n• Where exactly is the discomfort?\n• How long have you been feeling this way?\n• Does anything make it better or worse?\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
  }

  if (detect(t, ["sleep", "insomnia", "cant sleep", "trouble sleeping", "rest", "bedtime", "melatonin"])) {
    return `🌙 **Sleep**\n\n${WELLNESS.sleep}\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
  }

  if (detect(t, ["anxious", "anxiety", "depressed", "depression", "sad", "low mood", "mental health", "panic", "worry", "overwhelmed", "lonely", "hopeless", "stress", "stressed"])) {
    if (isMentalHealthCrisis(t)) return emergencyResponse(t);
    return `💚 **Mental health support**\n\nWhat you're feeling is real and it matters. You're not alone.\n\nEffective support exists — therapy (especially CBT), lifestyle changes, and medicines when needed. The most important step is reaching out for help.\n\n${detect(t, ["anxious", "anxiety", "panic"]) ? `\nFor anxiety: regular exercise, limiting caffeine, breathing techniques (try breathing in for 4 counts, hold for 4, out for 4), and mindfulness all have strong evidence. ${WELLNESS.mindfulness}` : ""}\n\n${detect(t, ["depressed", "depression", "sad", "hopeless"]) ? `\nDepression is a real illness — not a weakness. Physical activity, social connection, and consistent sleep all support mood alongside professional treatment.` : ""}\n\nIf you'd like to talk through what you're experiencing, I'm here to listen without judgement. 💚\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
  }

  if (detect(t, ["water", "hydrat", "drink", "fluid", "dehydrat", "thirst"])) {
    return `💧 **Hydration**\n\nWater makes up about 60% of your body. General guidance is 2–3 litres per day. Needs increase with exercise, hot weather, or illness.\n\n**Signs of dehydration:** Dark yellow urine, dry mouth, headache, fatigue, dizziness.\n\n**Practical tips:**\n1. Start the day with a glass of water before anything else\n2. Carry a water bottle — visibility is the best reminder\n3. Eat water-rich foods: cucumber, watermelon, oranges\n4. Drink a glass before each meal\n5. Herbal teas and milk count toward fluid intake\n\n**Common myth:** You don't need exactly 8 glasses — individual needs vary. Check your urine colour — pale yellow is ideal.\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
  }

  if (detect(t, ["exercise", "workout", "gym", "run", "walk", "fitness", "activity", "cardio", "strength", "muscle", "weight loss"])) {
    return `🏃 **Exercise and movement**\n\n${WELLNESS.exercise}\n\n**Types of exercise:**\n• **Cardio:** Walking, running, cycling, swimming — strengthens heart and lungs, improves mood\n• **Strength:** Weight training, resistance bands, bodyweight exercises — builds muscle and metabolism\n• **Flexibility:** Stretching, yoga — reduces injury risk\n• **Balance:** Yoga, tai chi — reduces fall risk\n\n**Just getting started?** Begin with 10–15 minutes of walking daily. Consistency matters far more than intensity at the start.\n\n💡 Exercise for how it makes you feel, not just for appearance. The mood and energy benefits are often felt after just one session.\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
  }

  const vitaminKey = Object.keys(NUTRITION_VITAMINS).find((k) => t.includes(k));
  if (vitaminKey) {
    return `🥗 **${vitaminKey.charAt(0).toUpperCase() + vitaminKey.slice(1)}**\n\n${NUTRITION_VITAMINS[vitaminKey]}\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
  }

  if (detect(t, ["protein", "carb", "fat", "fibre", "fiber", "nutrition", "diet", "eat", "food", "meal", "calorie", "nutrient", "vitamin", "mineral", "omega", "folate", "folic", "b12", "potassium"])) {
    return `🥗 **Nutrition basics**\n\nA balanced diet for most people:\n\n• **Half the plate:** vegetables and fruits\n• **Quarter plate:** quality protein (meat, fish, eggs, legumes, tofu)\n• **Quarter plate:** whole grain carbohydrates\n• **Plus:** healthy fats (olive oil, avocado, nuts) and 2–3 litres of water\n\n**Most impactful changes:**\n1. Eat more vegetables\n2. Choose whole grains over refined ones\n3. Reduce ultra-processed foods\n4. Eat regular meals — skipping meals disrupts blood sugar\n5. Stay hydrated\n\nAsk me about any specific vitamin or nutrient for more detail.\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
  }

  if (detect(t, ["prescription", "prescribed", "doctor gave"])) {
    return `📋 **Understanding prescriptions**\n\n**Common abbreviations:**\n• OD = once daily | BD/BID = twice daily | TDS/TID = three times daily\n• AC = before meals | PC = after meals | HS = at bedtime | PRN = as needed\n\n**Key parts of a prescription:**\n• Medicine name, dose, frequency, route, duration, and special instructions\n\nIf you have a specific medicine from your prescription you want explained, just tell me the name.\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
  }

  if (detect(t, ["blood test", "lab result", "test result", "report", "haemoglobin", "hemoglobin", "glucose", "creatinine", "cholesterol", "hba1c", "tsh", "wbc", "rbc", "platelet"])) {
    return `📊 **Understanding medical reports**\n\n• **Haemoglobin:** Low = possible anaemia. Normal: Men 13.5–17.5, Women 12–15.5 g/dL\n• **WBC:** High = possible infection. Normal: 4,500–11,000 cells/μL\n• **Platelets:** Normal: 150,000–400,000/μL\n• **Fasting glucose:** 70–99 = normal | 100–125 = prediabetes | 126+ = diabetes (mg/dL)\n• **HbA1c:** Under 5.7% = normal | 5.7–6.4% = prediabetes | 6.5%+ = diabetes\n• **Creatinine:** Elevated = possible kidney issue\n• **TSH:** High = underactive thyroid | Low = overactive thyroid\n• **Total cholesterol:** Under 200 mg/dL desirable | LDL under 100 ideal | HDL above 60 protective\n• **Vitamin D:** Under 20 ng/mL = deficiency | 20–50 = sufficient\n• **B12:** Under 200 pg/mL = low | Above 300 = normal\n\n💡 Always review results with your doctor — context matters. A result slightly outside the range is not always a problem.\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
  }

  if (detect(t, ["healthy", "wellness", "habit", "lifestyle", "tips", "advice", "wellbeing"])) {
    return `🌿 **Healthy habits that matter most**\n\n• **Sleep 7–9 hours** — affects weight, mood, immunity, and longevity\n• **Move every day** — even a 20-minute walk has significant benefits\n• **Eat mostly whole foods** — vegetables, fruits, legumes, whole grains, fish, nuts\n• **Stay hydrated** — 2–3 litres daily\n• **Manage stress** — chronic stress is as damaging as smoking for the heart\n• **Don't smoke** — the single most preventable cause of premature death\n• **Limit alcohol** — no amount is risk-free\n• **Connect with people** — strong social bonds predict longevity\n• **Regular check-ups** — prevention is far more powerful than treatment\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
  }

  return fallbackResponse();
}

// ─────────────────────────────────────────────
// CONTEXT-AWARE RESPONSE (used by Mate.jsx)
// ─────────────────────────────────────────────

export function mateAIResponseWithContext(prompt) {
  const t = lower(prompt);

  addToContext("user", prompt);

  // Context-aware follow-ups
  const isFollowUp = detect(t, ["what about", "and the", "tell me more", "more about", "what else", "go on", "elaborate", "how about", "any other", "what are the"]);

  if (isFollowUp && conversationContext.lastMedicine) {
    const med = MEDICINES[conversationContext.lastMedicine];
    if (med) {
      if (detect(t, ["side effect", "adverse"])) {
        const r = `💊 **Side effects of ${conversationContext.lastMedicine}:**\n\n${med.sideEffects}\n\n**Precautions:** ${med.precautions}\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
        addToContext("mate", r, "medicine");
        return r;
      }
      if (detect(t, ["dose", "dosage", "how much"])) {
        const r = `💊 **Dose for ${conversationContext.lastMedicine}:**\n\n${med.dose}\n\n💡 *${med.tip}*\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
        addToContext("mate", r, "medicine");
        return r;
      }
      if (detect(t, ["precaution", "warning", "avoid", "careful"])) {
        const r = `💊 **Precautions for ${conversationContext.lastMedicine}:**\n\n${med.precautions}\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
        addToContext("mate", r, "medicine");
        return r;
      }
    }
  }

  if (isFollowUp && conversationContext.lastDisease) {
    const disease = DISEASES[conversationContext.lastDisease];
    if (disease) {
      if (detect(t, ["symptom", "sign", "how do i know"])) {
        const r = `🩺 **Symptoms of ${conversationContext.lastDisease}:**\n\n${disease.symptoms}\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
        addToContext("mate", r, "disease");
        return r;
      }
      if (detect(t, ["treatment", "manage", "medicine for", "how to treat", "cure"])) {
        const r = `🩺 **Managing ${conversationContext.lastDisease}:**\n\n${disease.management}\n\n**Lifestyle:** ${disease.lifestyle}\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
        addToContext("mate", r, "disease");
        return r;
      }
      if (detect(t, ["lifestyle", "diet", "food for", "what should i eat"])) {
        const r = `🩺 **Lifestyle advice for ${conversationContext.lastDisease}:**\n\n${disease.lifestyle}\n\n⚕️ *${MEDICAL_DISCLAIMER}*`;
        addToContext("mate", r, "disease");
        return r;
      }
    }
  }

  // Detect topic for context tracking and follow-ups
  let topic = "general";
  const medResult = detectMedicine(t);
  const diseaseResult = detectDisease(t);

  if (medResult) { topic = "medicine"; conversationContext.lastMedicine = medResult.name; }
  else if (diseaseResult) { topic = "disease"; conversationContext.lastDisease = diseaseResult.name; }
  else if (detect(t, ["sleep", "insomnia", "rest"])) topic = "sleep";
  else if (detect(t, ["anxious", "anxiety", "depress", "stress", "mental"])) topic = "mental_health";
  else if (detectSymptom(t)) {
    topic = "symptom";
    const s = detectSymptom(t);
    if (s) conversationContext.lastSymptom = s.symptom;
  }

  const baseResponse = mateAIResponse(prompt);
  addToContext("mate", baseResponse, topic);
  return applyPersonality(baseResponse, topic, prompt);
}
