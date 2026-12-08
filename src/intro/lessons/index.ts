import type { IntroId } from '../../data/intro'
import { BLEND, GRID, PARTS, QUIZ, TONES, WHAT } from '../content'
import type { StepDef } from '../types'
import * as blend from './blend'
import * as grid from './grid'
import * as parts from './parts'
import * as quiz from './quiz'
import * as tones from './tones'
import * as what from './what'

/** The steps of every lesson, in order. */
export const LESSONS: Record<IntroId, StepDef[]> = {
  what: [
    { id: 'hi', say: WHAT.hi.say, View: what.Hi },
    { id: 'mystery', say: WHAT.mystery.say, kind: 'do', View: what.Mystery },
    { id: 'magic', say: WHAT.magic.say, kind: 'do', View: what.Magic },
    { id: 'horn', say: WHAT.horn.say, kind: 'do', View: what.Horn },
    { id: 'read', say: WHAT.read.say, View: what.Read },
    { id: 'check', say: WHAT.check.say, kind: 'check', View: what.Check },
    { id: 'bye', say: WHAT.bye.say, View: what.Bye },
  ],
  parts: [
    { id: 'syl', say: PARTS.syl.say, View: parts.SylStep },
    { id: 'split', say: PARTS.split.say, kind: 'do', View: parts.Split },
    { id: 'hat', say: PARTS.hat.say, kind: 'do', View: parts.Hat },
    { id: 'more', say: PARTS.more.say, kind: 'do', View: parts.More },
    { id: 'check1', say: PARTS.check1.say, kind: 'check', View: parts.Check1 },
    { id: 'check2', say: PARTS.check2.say, kind: 'check', View: parts.Check2 },
    { id: 'peek', say: PARTS.peek.say, View: parts.Peek },
    { id: 'whole', say: PARTS.whole.say, View: parts.Whole },
    { id: 'bye', say: PARTS.bye.say, View: parts.Bye },
  ],
  tones: [
    { id: 'hats', say: TONES.hats.say, kind: 'do', View: tones.Hats },
    { id: 'mama', say: TONES.mama.say, kind: 'do', View: tones.Mama },
    { id: 'roads', say: TONES.roads.say, kind: 'do', View: tones.Roads },
    { id: 'rhyme', say: TONES.rhyme.say, View: tones.Rhyme },
    { id: 'check1', say: TONES.check1.say, kind: 'check', secret: true, View: tones.Check1 },
    { id: 'check2', say: TONES.check2.say, kind: 'check', secret: true, View: tones.Check2 },
    { id: 'light', say: TONES.light.say, View: tones.Light },
    { id: 'bye', say: TONES.bye.say, View: tones.Bye },
  ],
  grid: [
    { id: 'house', say: GRID.house.say, kind: 'do', View: grid.HouseStep },
    { id: 'middle', say: GRID.middle.say, View: grid.Middle },
    { id: 'tall', say: GRID.tall.say, View: grid.Tall },
    { id: 'tail', say: GRID.tail.say, View: grid.Tail },
    { id: 'check1', say: GRID.check1.say, kind: 'check', View: grid.Check1 },
    { id: 'check2', say: GRID.check2.say, kind: 'check', View: grid.Check2 },
    { id: 'check3', say: GRID.check3.say, kind: 'check', View: grid.Check3 },
    { id: 'bye', say: GRID.bye.say, View: grid.Bye },
  ],
  blend: [
    { id: 'rhyme', say: BLEND.rhyme.say, View: blend.Rhyme },
    { id: 'demo1', say: BLEND.demo1.say, View: blend.Demo1 },
    { id: 'demo2', say: BLEND.demo2.say, View: blend.Demo2 },
    { id: 'you1', say: BLEND.you1.say, kind: 'do', View: blend.You1 },
    { id: 'you2', say: BLEND.you2.say, kind: 'do', View: blend.You2 },
    { id: 'check1', say: BLEND.check1.say, kind: 'check', View: blend.Check1 },
    { id: 'check2', say: BLEND.check2.say, kind: 'check', View: blend.Check2 },
    { id: 'bye', say: BLEND.bye.say, View: blend.Bye },
  ],
  quiz: [
    { id: 'start', say: QUIZ.start.say, View: quiz.Start },
    { id: 'q1', say: QUIZ.q1.say, kind: 'check', View: quiz.Q1 },
    { id: 'q2', say: QUIZ.q2.say, kind: 'check', View: quiz.Q2 },
    { id: 'q3', say: QUIZ.q3.say, kind: 'check', secret: true, View: quiz.Q3 },
    { id: 'q4', say: QUIZ.q4.say, kind: 'check', View: quiz.Q4 },
    { id: 'q5', say: QUIZ.q5.say, kind: 'check', View: quiz.Q5 },
    { id: 'q6', say: QUIZ.q6.say, kind: 'check', View: quiz.Q6 },
  ],
}
