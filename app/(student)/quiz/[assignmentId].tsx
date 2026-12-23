// The student's quiz. The paper arrives with the answer key stripped
// (redactAssignment on the server), so grading happens server-side: the student
// picks answers, submits, and the backend returns their score plus the concepts
// to re-study ("topics to review" - names only, the key never leaves the
// server). A submitted review opens straight to that score with the option to
// try again. Answers in progress are kept on the device as they are picked, so
// leaving, refreshing or losing connection never costs a student their work.
//
// Deliberate simplification: still no per-question right/wrong breakdown. The
// client never sees the key, so it has nothing to mark against; the topics hint
// is the answer-independent view of what went wrong.

import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import type { Question, Selections } from 'melda-shared';
import { api, ApiError } from '../../../src/api/client';
import { useApi } from '../../../src/api/useApi';
import { plainText } from '../../../src/plainText';
import { clearRecord, loadRecord, saveRecord } from '../../../src/state/deviceStore';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Loading,
  type PressState,
  RichText,
  Row,
  Screen,
  ScoreRing,
  Txt,
} from 'melda-shared/ui/components';
import { color, masteryTone, radius, sp, weight } from 'melda-shared/ui/tokens';

export default function Quiz() {
  const { assignmentId } = useLocalSearchParams<{ assignmentId: string }>();
  const router = useRouter();
  // Fetch the paper and, when it is linked to a lesson, that lesson too so the
  // "from lesson X" line can deep-link back to the teaching.
  const { data, loading, error, reload } = useApi(async () => {
    const assignment = await api.assignment(assignmentId);
    const lesson = assignment.assignment.lessonId
      ? await api.lesson(assignment.assignment.lessonId).catch(() => null)
      : null;
    return { assignment, lesson };
  });

  const [selections, setSelections] = useState<Selections>({});
  const [localScore, setLocalScore] = useState<number | null>(null);
  const [localTopics, setLocalTopics] = useState<string[] | null>(null);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [retaking, setRetaking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    let alive = true;
    void loadRecord<Selections>('quiz', assignmentId).then((draft) => {
      if (!alive || !draft || Object.keys(draft).length === 0) return;
      // Anything tapped while the draft was loading wins over the draft.
      setSelections((now) => ({ ...draft, ...now }));
      setRetaking(true);
      setRestored(true);
    });
    return () => {
      alive = false;
    };
  }, [assignmentId]);

  const select = (questionId: string, choiceIndex: number) => {
    const next = { ...selections, [questionId]: choiceIndex };
    setSelections(next);
    saveRecord('quiz', assignmentId, next);
  };

  // The score to display: the one just earned, or the stored one for an
  // already-submitted paper (unless the student chose to retake).
  const shownScore =
    localScore ?? (data?.assignment.submitted && !retaking ? data.assignment.scorePct : null);

  const answerable = data?.assignment.assignment.questions.filter((q) => q.choices?.length) ?? [];

  if (loading && !data) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Review' }} />
        <Loading />
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Review' }} />
        <ErrorState
          title="Could not load this review"
          message={error ?? undefined}
          onRetry={reload}
        />
      </Screen>
    );
  }

  const { assignment: student, lesson } = data;
  const assignment = student.assignment;

  const submit = async () => {
    setBusy(true);
    setFailed(null);
    try {
      const res = await api.submitAssignment(assignmentId, selections);
      setLocalScore(res.scorePct);
      setLocalTopics(res.topicsToReview);
      setRetaking(false);
      setRestored(false);
      clearRecord('quiz', assignmentId);
    } catch (e) {
      setFailed(
        e instanceof ApiError
          ? e.message
          : "Can't connect to MELDA right now. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const retake = () => {
    setLastScore(shownScore);
    setSelections({});
    setLocalScore(null);
    setLocalTopics(null);
    setRetaking(true);
  };

  if (shownScore !== null) {
    // Fresh submissions carry their topics in the response; a stored paper
    // carries them on the assignment read (server-computed, so re-opening a
    // result screen never leaks the key either).
    const topics =
      localTopics ?? (student.submitted && !retaking ? (student.topicsToReview ?? []) : []);
    return (
      <Screen>
        <Stack.Screen options={{ title: assignment.title }} />
        <Card
          style={{
            alignItems: 'center',
            gap: sp.sm,
            paddingBottom: sp.xxl,
            borderRadius: radius.xl,
            backgroundColor: color.accent,
          }}
        >
          <ScoreRing
            score={shownScore}
            label={masteryTone(shownScore).label}
            celebrate={shownScore >= 75}
          />
          <Txt variant="h1" c={color.inkInverse} center>
            {shownScore >= 75 ? 'Great work' : shownScore >= 50 ? 'Good start' : "That's okay"}
          </Txt>
          <Txt c={color.inkInverse} center>
            {shownScore >= 75
              ? 'You have this one down.'
              : shownScore >= 50
                ? 'Try it again to lock it in.'
                : 'Give it another go, and tell your teacher which parts are hard.'}
          </Txt>
        </Card>
        {topics.length ? (
          <Card>
            <Txt variant="small" w={weight.semibold}>
              Topics to review
            </Txt>
            <Txt variant="small" c={color.inkMuted} style={{ marginTop: sp.xs }}>
              Your missed questions were about:
            </Txt>
            <Row wrap gap={sp.xs} style={{ marginTop: sp.sm }}>
              {topics.map((t) => (
                <Badge key={t} label={t} tone="warn" />
              ))}
            </Row>
          </Card>
        ) : null}
        <Txt variant="tiny" c={color.inkMuted}>
          MELDA shares how the whole class did with your teacher.
        </Txt>
        <Button title="Back to my work" onPress={() => router.replace('/(student)')} />
        <Button title="Try again" icon="refresh" variant="secondary" onPress={retake} />
      </Screen>
    );
  }

  const previousScore = lastScore ?? (retaking ? student.scorePct : null);
  const allAnswered = answerable.every((q) => selections[q.id] !== undefined);

  return (
    <Screen>
      <Stack.Screen options={{ title: assignment.title }} />
      <Txt variant="body" c={color.inkSecondary}>
        {assignment.questions.length} question{assignment.questions.length === 1 ? '' : 's'} · pick
        the best answer.
      </Txt>
      {lesson ? (
        <Pressable
          onPress={() => router.push(`/(student)/lesson/${lesson.id}`)}
          accessible
          accessibilityRole="button"
          accessibilityLabel={`From the lesson ${lesson.title}. Revisit it.`}
          style={({ pressed }) => (pressed ? { opacity: 0.7 } : null)}
        >
          <Txt variant="small" c={color.accentInk} w={weight.semibold} style={{ marginTop: sp.xs }}>
            From the lesson {lesson.title} · revisit ›
          </Txt>
        </Pressable>
      ) : null}
      {previousScore !== null ? (
        <Txt variant="small" c={color.inkMuted}>
          Your last score was {previousScore}%.
        </Txt>
      ) : null}

      {restored ? (
        <Txt variant="small" c={color.okInk}>
          We kept the answers you had already picked.
        </Txt>
      ) : null}
      {error ? (
        <Txt variant="small" c={color.warnInk}>
          You seem to be offline. Your answers are safe on this device.
        </Txt>
      ) : null}

      {assignment.questions.map((q, i) => (
        <QuestionCard
          key={q.id}
          q={q}
          index={i}
          selected={selections[q.id]}
          onSelect={(ci) => select(q.id, ci)}
        />
      ))}

      {failed ? (
        <Txt variant="small" c={color.struggle}>
          {failed}
        </Txt>
      ) : null}

      <Button
        title="Submit answers"
        icon="check"
        loading={busy}
        disabled={!allAnswered}
        onPress={submit}
      />
      {!allAnswered ? (
        <Txt variant="tiny" c={color.inkMuted} center>
          Answer every question to submit.
        </Txt>
      ) : null}
    </Screen>
  );
}

function QuestionCard(props: {
  q: Question;
  index: number;
  selected: number | undefined;
  onSelect: (choiceIndex: number) => void;
}) {
  const { q, index, selected, onSelect } = props;
  return (
    <Card>
      <Txt
        variant="tiny"
        c={color.inkMuted}
        w={weight.semibold}
        style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}
      >
        Question {index + 1}
      </Txt>
      <View nativeID={`q-${q.id}-prompt`} style={{ marginTop: sp.xs }}>
        {isPlain(q.prompt) ? <Txt variant="h3">{q.prompt}</Txt> : <RichText>{q.prompt}</RichText>}
      </View>
      {q.choices?.length ? (
        // The choices of one question are a radiogroup named by its prompt, and
        // each choice carries aria-checked (react-native-web drops the legacy
        // accessibilityState mapping), so a screen reader can tell which answer
        // is picked.
        <View
          accessibilityRole="radiogroup"
          aria-labelledby={`q-${q.id}-prompt`}
          style={{ gap: sp.sm, marginTop: sp.md }}
        >
          {q.choices.map((choice, ci) => (
            <Choice
              key={ci}
              label={choice}
              selected={selected === ci}
              onPress={() => onSelect(ci)}
            />
          ))}
        </View>
      ) : (
        // Short-answer questions have no choices to grade, so there is nothing to
        // submit for them; the student talks these through in class.
        <Txt variant="small" c={color.inkMuted} style={{ marginTop: sp.sm }}>
          Talk this one through with your class.
        </Txt>
      )}
    </Card>
  );
}

// Most prompts and choices are plain prose and keep their own text style; only
// ones that carry Markdown or LaTeX go through the rich renderer.
const isPlain = (text: string) => plainText(text) === text.trim();

function Choice(props: { label: string; selected: boolean; onPress: () => void }) {
  const { label, selected, onPress } = props;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={plainText(label)}
      aria-checked={selected}
      accessibilityState={{ checked: selected }}
      style={({ focused }: PressState) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: sp.md,
        borderWidth: 1,
        borderColor: selected ? color.accent : color.border,
        backgroundColor: selected ? color.accentSoft : color.card,
        borderRadius: radius.md,
        paddingVertical: sp.md,
        paddingHorizontal: sp.md,
        boxShadow: focused ? `0 0 0 2px ${color.accent}` : undefined,
      })}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: radius.pill,
          borderWidth: 2,
          borderColor: selected ? color.accent : color.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {selected ? (
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: radius.pill,
              backgroundColor: color.accent,
            }}
          />
        ) : null}
      </View>
      {isPlain(label) ? (
        <Txt variant="body" c={selected ? color.accentInk : color.ink} style={{ flex: 1 }}>
          {label}
        </Txt>
      ) : (
        <RichText style={{ flex: 1 }}>{label}</RichText>
      )}
    </Pressable>
  );
}
