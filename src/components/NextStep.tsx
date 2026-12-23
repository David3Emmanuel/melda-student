// The end of a lesson: one obvious thing to do next. Its review if that is still
// to do, otherwise the next lesson, otherwise back home (also the fallback when
// the lists cannot load, so the lesson never ends on an error).

import { useRouter } from 'expo-router';
import { Button, Card, Txt } from 'melda-shared/ui/components';
import { color, sp } from 'melda-shared/ui/tokens';
import { api } from '../api/client';
import { useApi } from '../api/useApi';
import { useSession } from '../state/store';

export function NextStep({ lessonId }: { lessonId: string }) {
  const router = useRouter();
  const classId = useSession((s) => s.currentClass?.id) ?? '';
  const { data, loading } = useApi(async () => {
    const [reviews, lessons] = await Promise.all([api.assignments(classId), api.lessons(classId)]);
    return { reviews, lessons };
  });
  if (loading && !data) return null;

  const review = data?.reviews.find((r) => r.assignment.lessonId === lessonId && !r.submitted);
  const at = data?.lessons.findIndex((l) => l.id === lessonId) ?? -1;
  const next = at >= 0 ? data?.lessons[at + 1] : undefined;

  return (
    <Card style={{ gap: sp.sm }}>
      <Txt variant="h3">You reached the end</Txt>
      <Txt variant="small" c={color.inkMuted}>
        {review
          ? `See what stuck: ${review.assignment.title}`
          : next
            ? `Up next: ${next.title}`
            : 'That is every lesson for now.'}
      </Txt>
      {review ? (
        <Button
          title="Take the review"
          icon="reviews"
          onPress={() => router.push(`/(student)/quiz/${review.assignment.id}`)}
        />
      ) : next ? (
        <Button
          title="Next lesson"
          icon="next"
          onPress={() => router.push(`/(student)/lesson/${next.id}`)}
        />
      ) : (
        <Button
          title="Back to my work"
          variant="secondary"
          onPress={() => router.replace('/(student)')}
        />
      )}
    </Card>
  );
}
