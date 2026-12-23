// Lessons as a grid of tappable covers - the same grid the Home and Saved tabs both
// show, so it lives here once. Tapping opens the reader. Shows the MELDA
// explanation count when the teacher has added any, the student's cue that there
// is extra help inside.

import { useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Lesson } from 'melda-shared';
import { Card, Icon, LessonCover, Row, Txt } from 'melda-shared/ui/components';
import { color, sp, weight } from 'melda-shared/ui/tokens';
import { plainText } from '../plainText';

export function LessonGrid({ lessons }: { lessons: Lesson[] }) {
  const wide = useWindowDimensions().width >= 700;
  // Just under a half or a third, leaving room for the gaps. The cap keeps a last,
  // lone card the same size as the rest.
  const cell = wide
    ? ({ flexBasis: '31%', maxWidth: '32.4%' } as const)
    : ({ flexBasis: '46%', maxWidth: '48.5%' } as const);
  return (
    <Row wrap gap={sp.md} style={{ alignItems: 'stretch' }}>
      {lessons.map((l) => (
        <View key={l.id} style={{ ...cell, flexGrow: 1 }}>
          <LessonCard lesson={l} />
        </View>
      ))}
    </Row>
  );
}

function LessonCard({ lesson }: { lesson: Lesson }) {
  const router = useRouter();
  return (
    <Card
      onPress={() => router.push(`/(student)/lesson/${lesson.id}`)}
      style={{ flex: 1, padding: 0, overflow: 'hidden' }}
    >
      <LessonCover seed={lesson.id} />
      <View style={{ padding: sp.md }}>
        <Txt w={weight.semibold}>{lesson.title}</Txt>
        <Txt variant="small" c={color.inkMuted} numberOfLines={2} style={{ marginTop: 2 }}>
          {plainText(lesson.summary)}
        </Txt>
        {lesson.adaptations.length ? (
          <Row gap={sp.xs} style={{ marginTop: sp.sm }}>
            <Icon name="sparkle" size={12} color={color.accentInk} />
            <Txt variant="tiny" c={color.accentInk}>
              {lesson.adaptations.length} MELDA explanation
              {lesson.adaptations.length > 1 ? 's' : ''}
            </Txt>
          </Row>
        ) : null}
      </View>
    </Card>
  );
}
