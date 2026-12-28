#!/usr/bin/env python3
"""Regenerate the local Experiences page from a résumé. Requires pdfplumber.

Run: python3 update_experiences.py resume.pdf [--page path/to/index.html]
Review the generated HTML before publishing. Never upload the résumé.
"""
import argparse
import hashlib
from html import escape
from pathlib import Path
import re
import pdfplumber

# Use edited copy only for exact matches of the original role, dates and bullets.
# A changed entry automatically reverts to the updated text extracted from the PDF.
summaries = {
    '31106e6cbd2abb57': [
        'I modeled satellite debris interception paths using multi-body dynamics and analyzed how to mitigate the risk of satellite collisions in low Earth orbit (LEO).',
        'I participated in Lockheed Martin’s STEM internship in Sunnyvale, where I worked alongside aerospace and defense engineers. I gained hands-on exposure to mission-driven engineering and the development process behind defense systems. I also gained technical experience in SolidWorks, AutoCAD, MATLAB, and Python.'
    ],
    'b1421e2e33e21e75': [
        'I worked with Dr. Ramanakumar Sankar to study vortex formation on Jupiter using NASA’s JunoCam data. I conducted the analysis in Python and MATLAB and deepened my understanding of fluid dynamics and zonal wind gradients.',
        'I composed a research paper titled “Drivers of Transient Vortices in the Jovian Atmosphere,” to be published in Icarus, the International Journal of Planetary Science.'
    ],
    '9a86f312c127cdaa': [
        'I collaborated with Dr. Daniel V. Cotton on a project to map the distribution of carbon monoxide in Venus’ atmosphere. I processed Hubble Space Telescope data using polarimetry and modeled the observations in ImageJ and Polaris.',
        'I studied light behavior, optics, and planetary atmospheres. I also catalogued MIRA’s research newsletters dating back to 1978 and coded an online database for them.'
    ],
}
date = r"[A-Za-z]{3,9}\.? +\d{4}"
job = re.compile(rf"(.+?) at (.+), +({date}) *[-–—] *({date}|Present|Current)", re.I)
start = re.compile(r"(?:Work |Professional |Relevant )?Experiences?", re.I)
end = re.compile(r"Honors(?: *[&+] *Awards)?|Awards|Education|Projects|Skills|Publications|Activities|Leadership|Interests|Certifications", re.I)
contact = re.compile(r"@|https?://|www\.|(?:\d[\s.()\-]*){10}", re.I)

def extract(path):
    with pdfplumber.open(path) as pdf:
        lines = [line.strip() for page in pdf.pages for line in page.extract_text().splitlines() if line.strip()]
    begin = next((i for i,line in enumerate(lines) if start.fullmatch(line)), None)
    if begin is None:
        raise ValueError("Missing Experience heading. No changes made.")
    stop = next((i for i in range(begin+1,len(lines)) if end.fullmatch(lines[i])),None)
    if stop is None:
        raise ValueError("Cannot safely identify the next section. No changes made.")
    entries = []
    for line in lines[begin+1:stop]:
        if contact.search(line):
            raise ValueError("Possible contact information in the selected section. No changes made.")
        heading = job.fullmatch(line)
        if heading:
            entries.append((*heading.groups(), []))
        elif entries and re.match(r'^[●•▪-] +',line):
            entries[-1][4].append(line[1:].strip())
        elif entries and entries[-1][4] and not re.search(r'\b\d{4}\s*[-–—]', line):
            entries[-1][4][-1] += ' ' + line
        else:
            raise ValueError("Unexpected experience layout. No changes made.")
    if not entries or any(not e[4] for e in entries):
        raise ValueError("An experience is missing its details. No changes made.")
    return entries

def key(entry):
    return hashlib.sha256('\n'.join([*entry[:4], *entry[4]]).encode()).hexdigest()[:16]

def render(entry):
    role, org, first, last = map(escape, entry[:4])
    paragraphs = summaries.get(key(entry),entry[4])
    details = '\n'.join(f'          <p>{escape(p)}</p>' for p in paragraphs)
    return f'''      <section>
        <header>{first} – {last}<span>{role}</span></header>
        <div>
          <h2>{org}</h2>
{details}
        </div>
      </section>'''

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pdf',type=Path)
    parser.add_argument('--page',type=Path,default=Path(__file__).resolve().parent.parent/'experiences'/'index.html')
    args = parser.parse_args()
    entries = extract(args.pdf)
    html = args.page.read_text(encoding='utf-8')
    before, after = '    <!-- begin experience -->', '    <!-- end experience -->'
    if html.count(before)!=1 or html.count(after)!=1 or html.index(before)>html.index(after):
        raise ValueError("Missing or misplaced HTML markers. No changes made.")
    content = '\n'.join(map(render,entries))
    args.page.write_text(html.split(before)[0]+before+'\n'+content+'\n'+after+html.split(after)[1], encoding='utf-8')
    print(f'Updated {len(entries)} roles in {args.page}. Review before publishing.')
