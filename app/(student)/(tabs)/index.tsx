// The student's home. The next review to do leads, then two lists: the reviews they have been set (each showing
// their own status and score, never a classmate's) and the lessons they can read.
// Both come from the backend scoped to this student (GET /classes/:id/assignments
// and /lessons); useApi refetches on focus, so a score appears here the moment a
// submitted quiz sends them back.

import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import type { StudentAssignment } from 'melda-shared';
import { api } from '../../../src/api/client';
import { useApi } from '../../../src/api/useApi';
import { ClassSwitcher } from '../../../src/components/ClassSwitcher';
import { LessonGrid } from '../../../src/components/LessonCard';
import { sortReviews } from '../../../src/sortReviews';
import { useSession } from '../../../src/state/store';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Hero,
  Icon,
  Loading,
  Row,
  Screen,
  Txt,
} from 'melda-shared/ui/components';
import { color, dueLabel, sp, toneStyle, weight } from 'melda-shared/ui/tokens';

export default function StudentHome() {
  const router = useRouter();
  const classId = useSession((s) => s.currentClass?.id) ?? '';
  const className = useSession((s) => s.currentClass?.name);
  const name = useSession((s) => s.user?.name);
  const signOut = useSession((s) => s.signOut);
  const firstName = name?.split(' ')[0] ?? 'there';

  const { data, loading, error, reload } = useApi(async () => {
    const [assignments, lessons] = await Promise.all([
      api.assignments(classId),
      api.lessons(classId),
    ]);
    return { assignments, lessons };
  });

  const focused = useIsFocused();

  const reviews = sortReviews(data?.assignments ?? []);
  const isOpen = (r: StudentAssignment) => !r.submitted && !dueLabel(r.assignment.dueAt).closed;
  // sortReviews puts open work first, soonest due on top, so the first one is next.
  const openCount = reviews.filter(isOpen).length;
  const next = openCount > 0 ? reviews[0] : null;
  const others = next ? reviews.slice(1) : reviews;

  const hero = (
    <Hero artTop={52}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt c={color.inkInverse} style={{ flex: 1 }}>
          {className}
        </Txt>
        <Button title="Sign out" variant="inverseGhost" size="sm" onPress={signOut} />
      </Row>
      <Txt variant="display" c={color.inkInverse} style={{ maxWidth: 210 }}>
        Hi, {firstName}
      </Txt>
      <Txt c={color.inkInverse} style={{ marginTop: sp.sm, minHeight: 44, maxWidth: 200 }}>
        {!data
          ? ''
          : openCount === 0
            ? 'No reviews waiting for you.'
            : `${openCount} review${openCount === 1 ? '' : 's'} to do.`}
      </Txt>
    </Hero>
  );

  return (
    <Screen hero={hero} onRefresh={reload}>
      {focused ? <StatusBar style="light" /> : null}
      {next ? <NextReview review={next} /> : null}
      {/* With no card to overlap the panel, clear it before the content starts. */}
      <View style={next ? undefined : { marginTop: 84 }}>
        <ClassSwitcher />
      </View>
      {loading && !data ? <Loading /> : null}

      {error && !data ? (
        <ErrorState title="Could not load your work" message={error} onRetry={reload} />
      ) : null}
      {error && data ? (
        <Txt variant="small" c={color.warnInk}>
          Couldn't refresh. Showing your latest work.
        </Txt>
      ) : null}

      {data ? (
        <>
          {others.length || !next ? (
            <Txt variant="h2">{next ? 'More reviews' : 'Your reviews'}</Txt>
          ) : null}
          {reviews.length === 0 ? (
            <EmptyState
              title="No reviews yet"
              body="When your teacher sets one, it shows up here."
              art="reviews"
            />
          ) : (
            others.map((r) => <ReviewCard key={r.assignment.id} review={r} />)
          )}

          <Txt variant="h2" style={{ marginTop: sp.sm }}>
            Your lessons
          </Txt>
          {data.lessons.length === 0 ? (
            <EmptyState
              title="No lessons yet"
              body="Your teacher's published lessons will appear here."
              art="book"
            />
          ) : (
            <LessonGrid lessons={data.lessons} />
          )}
        </>
      ) : null}
    </Screen>
  );
}

const questionCount = (n: number) => `${n} question${n === 1 ? '' : 's'}`;

/** The one review to do next, overlapping the hero. */
function NextReview({ review }: { review: StudentAssignment }) {
  const router = useRouter();
  const { assignment } = review;
  const due = dueLabel(assignment.dueAt);
  return (
    <Card
      style={{ gap: sp.sm, padding: sp.xl, boxShadow: '0px 10px 28px rgba(20, 40, 140, 0.16)' }}
    >
      <Row style={{ justifyContent: 'space-between' }}>
        <Badge label="Up next" tone="violet" />
        {due.text ? (
          <Txt variant="small" w={weight.semibold} c={toneStyle(due.tone).fg}>
            {due.text}
          </Txt>
        ) : null}
      </Row>
      <Txt variant="h1">{assignment.title}</Txt>
      <Txt variant="small" c={color.inkMuted}>
        {questionCount(assignment.questions.length)}
      </Txt>
      <Button
        title="Start the review"
        style={{ marginTop: sp.sm }}
        onPress={() => router.push(`/(student)/quiz/${assignment.id}`)}
      />
    </Card>
  );
}

function ReviewCard({ review }: { review: StudentAssignment }) {
  const router = useRouter();
  const { assignment, submitted, scorePct } = review;
  const due = dueLabel(assignment.dueAt);
  return (
    <Card onPress={() => router.push(`/(student)/quiz/${assignment.id}`)}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Badge label={submitted ? 'Submitted' : 'To do'} tone={submitted ? 'ok' : 'warn'} dot />
        {submitted && scorePct !== null ? (
          <Txt variant="tiny" c={color.inkMuted}>
            Scored {scorePct}%
          </Txt>
        ) : null}
      </Row>
      <Txt variant="h3" style={{ marginTop: sp.sm }}>
        {assignment.title}
      </Txt>
      <Row style={{ justifyContent: 'space-between', marginTop: 2 }}>
        <Txt variant="small" c={color.inkMuted}>
          {questionCount(assignment.questions.length)}
        </Txt>
        {/* Handed in means the deadline no longer matters. */}
        {due.text && !(submitted && due.closed) ? (
          <Txt variant="small" w={weight.semibold} c={toneStyle(due.tone).fg}>
            {due.text}
          </Txt>
        ) : null}
      </Row>
      {/* The card itself is the control (a Pressable): one target,
                        no nested <button>, one keyboard focus stop. The label
                        keeps the affordance visible. */}
      <Row gap={sp.xs} style={{ marginTop: sp.md }}>
        <Txt variant="small" w={weight.semibold} c={color.accent}>
          {submitted ? 'Retake the review' : 'Start the review'}
        </Txt>
        <Icon name="next" size={14} color={color.accent} />
      </Row>
    </Card>
  );
}
