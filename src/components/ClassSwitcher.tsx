// The student's classes as pills, plus the way into another one. Switching sets
// the session's current class, which every screen reads.

import { useRouter } from 'expo-router';
import { Button, Row } from 'melda-shared/ui/components';
import { sp } from 'melda-shared/ui/tokens';
import { useSession } from '../state/store';

export function ClassSwitcher() {
  const router = useRouter();
  const classes = useSession((s) => s.classes);
  const currentId = useSession((s) => s.currentClass?.id);
  const setCurrentClass = useSession((s) => s.setCurrentClass);
  return (
    <Row wrap gap={sp.sm}>
      {classes.length > 1
        ? classes.map((c) => (
            <Button
              key={c.id}
              title={c.name}
              size="sm"
              variant={c.id === currentId ? 'primary' : 'secondary'}
              onPress={() => setCurrentClass(c)}
            />
          ))
        : null}
      <Button
        title="Join another class"
        icon="plus"
        variant="ghost"
        size="sm"
        onPress={() => router.push('/join-class')}
      />
    </Row>
  );
}
