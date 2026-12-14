// A small, deterministic parser. The caller always shows the result for review.
const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
const monthName = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
const dayNumber = '(\\d{1,2})(?:st|nd|rd|th)?'
const yearNumber = '(?:,?\\s+(\\d{4}))?\\b'
const monthFirst = new RegExp('\\b' + monthName + '\\.?\\s+' + dayNumber + yearNumber, 'i')
const dayFirst = new RegExp('\\b' + dayNumber + '\\s+' + monthName + '\\.?' + yearNumber, 'i')
const pad = n => String(n).padStart(2, '0')
const dueMarker = /\b(?:deadline|last date|on or before|due (?:by|on)|by)\b/i

function localDate(date) {
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
}

function readDate(text, now) {
  // Prefer an explicit due date over a circular's issue date.
  const fragments = text.split(dueMarker)
  const dateText = fragments.reverse().find(s => /\d{1,2}[./-]\d|\b(?:today|tomorrow)\b/i.test(s) || monthFirst.test(s) || dayFirst.test(s)) || text
  let year, month, day
  const iso = dateText.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/)
  const numeric = dateText.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{4})\b/)
  const md = dateText.match(monthFirst)
  const dm = dateText.match(dayFirst)
  if (iso) {
    [, year, month, day] = iso
  } else if (numeric) {
    [, day, month, year] = numeric
  } else if (md || dm) {
    const name = md ? md[1] : dm[2]
    month = months.indexOf(name.slice(0, 3).toLowerCase()) + 1
    day = md ? md[2] : dm[1]
    year = (md || dm)[3]
  } else if (/\b(today|tomorrow)\b/i.test(dateText)) {
    const date = new Date(now)
    if (/\btomorrow\b/i.test(dateText)) date.setDate(date.getDate() + 1)
    return localDate(date)
  } else return ''

  const date = new Date(Number(year || now.getFullYear()), month - 1, Number(day))
  if (!year && localDate(date) < localDate(now)) date.setFullYear(date.getFullYear() + 1)
  // JS rolls invalid dates into the next month. Never assign a rolled deadline.
  if (date.getMonth() !== month - 1 || date.getDate() !== Number(day)) return ''
  return localDate(date)
}

function readTime(text) {
  const clock = text.match(/\b(\d{1,2})(?::([0-5]\d))?\s*([ap])\.?m\b/i)
  if (clock && Number(clock[1]) >= 1 && Number(clock[1]) <= 12) {
    const hour = Number(clock[1]) % 12 + (clock[3].toLowerCase() === 'p' ? 12 : 0)
    return pad(hour) + ':' + (clock[2] || '00')
  }
  const military = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/)
  if (military) return pad(military[1]) + ':' + military[2]
  if (/\bnoon\b/i.test(text)) return '12:00'
  if (/\bmidnight\b/i.test(text)) return '00:00'
  return ''
}

const categoryRules = [
  ['Emergency announcement', /\b(emergency|evacuat\w*|safety alert)\b/i],
  ['Scholarship', /\bscholarships?\b/i],
  ['Internship', /\binternships?\b/i],
  ['Placement', /\b(placements?|recruitment|campus drive)\b/i],
  ['Hackathon', /\bhackathons?\b/i],
  ['Workshop', /\bworkshops?\b/i],
  ['Examination', /\b(exams?|examinations?|midterms?|mid[- ]sem\w*|hall tickets?)\b/i],
  ['Assignment', /\b(assignments?|homework|lab records?)\b/i],
  ['Cultural event', /\b(cultural|dance|photography|music|theatre)\b/i],
  ['Technical event', /\b(technical|coding|robotics|tech fest)\b/i],
  ['Academic', /\b(projects?|abstracts?|academic|seminars?|classes|reports?|lectures?|labs?)\b/i],
]

const years = ['first|1st|1|I', 'second|2nd|2|II', 'third|3rd|3|III', 'fourth|4th|4|IV|final']
const titleCase = text => text.replace(/\b\w/g, letter => letter.toUpperCase())

function readAction(text) {
  // If several instructions appear together, favor the one with a deadline.
  const instructions = [...text.matchAll(/\b(submit|upload|register|attend|apply|pay|complete|prepare|bring|collect|join|send|fill|confirm|download|present|report)\b\s+([^.!?\n]+)/gi)]
  const instruction = instructions.find(match => /\b(by|before|deadline)\b/i.test(match[2])) || instructions[0]
  if (!instruction) return ''
  const verb = instruction[1].toLowerCase()
  const object = instruction[2].replace(/^(their|your)\s+/i, '')
    .split(/,|\b(?:before|by|on|at|no later than|today|tomorrow|latest|from|until|deadline)\b/i)[0].trim()
  if (!object) return titleCase(verb)
  if (verb === 'submit' && /\bproject abstracts?\b/i.test(object)) return 'Submit project abstract'
  return (titleCase(verb) + ' ' + object).slice(0, 160)
}

function readTitle(text, action, category) {
  const subject = text.match(/^(?:subject|sub|title)\s*[:–-]\s*(.+)$/im)
  if (subject) return subject[1].trim().slice(0, 120)
  if (/\bminor project abstracts?\b/i.test(text)) return 'Minor Project Abstract Submission'
  if (action.startsWith('Register for ')) return titleCase(action.slice(13).replace(/^the /i, '')) + ' Registration'
  if (action.startsWith('Submit ')) return titleCase(action.slice(7)) + ' Submission'
  if (action) return action.slice(0, 120)
  if (category !== 'General announcement') return category + ' notice'
  return text.split(/[.!?\n]/)[0].slice(0, 100)
}

export function extractNotice(input, departments = [], now = new Date()) {
  const text = input.trim().replace(/[ \t]+/g, ' ')
  const category = categoryRules.find(([, pattern]) => pattern.test(text))?.[0] || 'General announcement'
  const action = readAction(text)
  const year = years.findIndex(y => new RegExp('\\b(?:' + y + ')[\\s-]*year\\b|\\byear[\\s-]*(?:' + y + ')\\b', 'i').test(text)) + 1
  const section = text.match(/\b(?:sec(?:tion)?)[\s.:-]+([a-z\d]+)\b/i)?.[1].toUpperCase() || ''
  const words = ' ' + text.replace(/[^\p{L}\d]+/gu, ' ').trim() + ' '
  const dept = departments.find(d => {
    // An uppercase short code keeps "it" and "me" in prose from matching.
    const code = ' ' + d.code.toUpperCase() + ' '
    return (d.code.length <= 2 ? words : words.toUpperCase()).includes(code)
      || words.toLowerCase().includes(' ' + d.name.toLowerCase() + ' ')
  })
  return {
    title: readTitle(text, action, category).slice(0, 120),
    category, action, year, section, deptId: dept?.id || '',
    date: readDate(text, now),
    time: readTime(text.split(dueMarker).at(-1)) || readTime(text),
  }
}

// Dates are generated when the composer opens, even in long-lived demo sessions.
export function sampleNotices(now = new Date()) {
  function after(days) {
    const date = new Date(now)
    date.setDate(date.getDate() + days)
    return date.toLocaleDateString('en-US', {month: 'long', day: 'numeric', year: 'numeric'})
  }
  return [
    {label: 'Project abstract', text: 'All third-year IT students must submit their minor project abstracts on or before ' + after(7) + ', by 5 PM.'},
    {label: 'Workshop', text: 'Third-year IT students in Section A should register for the Cloud Computing workshop by ' + after(3) + ' at 2:30 PM.'},
    {label: 'Scholarship', text: 'All third-year IT students must apply for the Merit Scholarship by ' + after(12) + ' at noon.'},
  ]
}

// Load PDF.js and its local worker only for PDF circulars. Scans require pasted text.
export async function readCircular(file) {
  if (file.size > 4 * 1024 * 1024) throw Error('Choose a circular under 4 MB.')
  let content
  if (/\.(txt|md)$/i.test(file.name)) {
    content = await file.text()
  } else if (/\.pdf$/i.test(file.name)) {
    const [pdf, worker] = await Promise.all([
      import('pdfjs-dist/build/pdf.mjs'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ])
    pdf.GlobalWorkerOptions.workerSrc = worker.default
    const loading = pdf.getDocument({data: await file.arrayBuffer(), isEvalSupported: false})
    const pages = []
    try {
      const doc = await loading.promise
      if (doc.numPages > 10) throw Error()
      for (let index = 1; index <= doc.numPages; index++) {
        const page = await doc.getPage(index)
        const text = await page.getTextContent()
        pages.push(text.items.map(item => item.str).join(' '))
      }
    } catch {
      throw Error('Use a text PDF of up to 10 pages without a password, or paste the notice below.')
    } finally {
      await loading.destroy()
    }
    content = pages.join('\n')
  } else throw Error('Choose a TXT, Markdown or PDF circular.')
  if (!content.trim()) throw Error('No selectable text found. Paste the circular text instead.')
  if (content.length > 8000) throw Error('Paste a shorter excerpt of up to 8,000 characters.')
  return content.trim()
}
