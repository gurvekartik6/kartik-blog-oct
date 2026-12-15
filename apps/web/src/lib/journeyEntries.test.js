import {describe,it,expect} from 'vitest';
import {journeyEntries} from './journeyEntries.js';
describe('journey entries',()=>{
 it('preserves source order, extracts dates, and categorizes existing titles',()=>{
  const rows=journeyEntries([{number:'01',title:'Computer Instructor',description:'April 2022 – September 2022. Taught computer skills.'},{number:'02',title:'B.Tech in Computer Science',description:'2025 – 2028. Pursuing a degree.'},{number:'03',title:'App Head',description:'September 2026 – Present. Leading initiatives.'}]);
  expect(rows.map(row=>row.category)).toEqual(['teaching','education','leadership']);
  expect(rows[0].date).toBe('April 2022 – September 2022');
  expect(rows[0].description).toBe('Taught computer skills.');
  expect(rows[2].date).toBe('September 2026 – Present');
  expect(rows[2].number).toBe('03');
 });
 it('retains descriptions without date prefixes and handles absent data',()=>{
  expect(journeyEntries(null)).toEqual([]);
  expect(journeyEntries([{title:'Android Development Intern',description:'Worked on an application.'}])[0]).toMatchObject({date:'',description:'Worked on an application.',category:'internship'});
 });
});
