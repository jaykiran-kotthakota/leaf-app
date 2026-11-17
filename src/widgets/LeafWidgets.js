import React from 'react';
import { FlexWidget, TextWidget, ListWidget } from 'react-native-android-widget';
import { lightColors, darkColors } from '../theme/colors';

// Widget colours must be plain hex; these come straight from the paper palette.
export const widgetPalette = (dark) => {
  const c = dark ? darkColors : lightColors;
  return { bg: c.bg, surface: c.surface, text: c.text, muted: c.textMuted, faint: c.textFaint, accent: c.primary, onAccent: c.onPrimary, danger: c.danger, border: c.border };
};

const SANS = 'Inter_400Regular';
const SEMI = 'Inter_600SemiBold';
const open = (uri) => ({ clickAction: 'OPEN_URI', clickActionData: { uri } });

function Shell({ p, title, children, headerUri = 'leaf://' }) {
  return (
    <FlexWidget style={{ height: 'match_parent', width: 'match_parent', backgroundColor: p.bg, borderRadius: 20, padding: 14, flexDirection: 'column' }}>
      <FlexWidget {...open(headerUri)} style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <TextWidget text={title} style={{ fontFamily: SEMI, fontSize: 15, color: p.text }} />
        <TextWidget text="Leaf" style={{ fontFamily: SANS, fontSize: 13, color: p.accent }} />
      </FlexWidget>
      {children}
    </FlexWidget>
  );
}

function Empty({ p, message, cta, uri }) {
  return (
    <FlexWidget style={{ width: 'match_parent', height: 'match_parent', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
      <TextWidget text={message} style={{ fontFamily: SANS, fontSize: 14, color: p.muted, textAlign: 'center' }} />
      <FlexWidget {...open(uri)} style={{ marginTop: 10, backgroundColor: p.accent, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8 }}>
        <TextWidget text={cta} style={{ fontFamily: SEMI, fontSize: 13, color: p.onAccent }} />
      </FlexWidget>
    </FlexWidget>
  );
}

const More = ({ p, more, uri }) => (more > 0 ? (
  <FlexWidget {...open(uri)} style={{ width: 'match_parent', paddingVertical: 6 }}>
    <TextWidget text={`+${more} more`} style={{ fontFamily: SEMI, fontSize: 13, color: p.accent }} />
  </FlexWidget>
) : null);

export function RecentWidget({ data, dark }) {
  const p = widgetPalette(dark);
  return (
    <Shell p={p} title="Recent notes">
      {data.empty ? <Empty p={p} message="No notes yet." cta="New note" uri="leaf://new" /> : (
        <ListWidget style={{ height: 'match_parent', width: 'match_parent' }}>
          {data.items.map((n) => (
            <FlexWidget key={n.id} {...open(`leaf://note/${n.id}`)} style={{ width: 'match_parent', flexDirection: 'column', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: p.border }}>
              <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between' }}>
                <TextWidget text={`${n.pinned ? '• ' : ''}${n.title}`} maxLines={1} truncate="END" style={{ fontFamily: SEMI, fontSize: 14, color: p.text }} />
                <TextWidget text={n.updatedLabel} style={{ fontFamily: SANS, fontSize: 13, color: p.faint }} />
              </FlexWidget>
              {n.preview ? <TextWidget text={n.preview} maxLines={1} truncate="END" style={{ fontFamily: SANS, fontSize: 13, color: p.muted }} /> : null}
            </FlexWidget>
          ))}
          <More p={p} more={data.more} uri="leaf://" />
        </ListWidget>
      )}
    </Shell>
  );
}

const Action = ({ p, label, uri, primary }) => (
  <FlexWidget {...open(uri)} accessibilityLabel={label} style={{ flex: 1, marginHorizontal: 3, paddingVertical: 10, borderRadius: 14, alignItems: 'center', backgroundColor: primary ? p.accent : p.surface }}>
    <TextWidget text={label} maxLines={1} style={{ fontFamily: SEMI, fontSize: 13, color: primary ? p.onAccent : p.text }} />
  </FlexWidget>
);

export function QuickWidget({ data, dark }) {
  const p = widgetPalette(dark);
  const sub = data.lastTitle ? `${data.count} note${data.count === 1 ? '' : 's'} · last: ${data.lastTitle}` : 'Capture your first thought';
  return (
    <Shell p={p} title="New note" headerUri="leaf://new">
      <TextWidget text={sub} maxLines={1} truncate="END" style={{ fontFamily: SANS, fontSize: 13, color: p.muted, marginBottom: 10 }} />
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row' }}>
        <Action p={p} label="Note" uri="leaf://new" primary />
        <Action p={p} label="Checklist" uri="leaf://new?template=checklist" />
        <Action p={p} label="Search" uri="leaf://search" />
      </FlexWidget>
    </Shell>
  );
}

export function TasksWidget({ data, dark }) {
  const p = widgetPalette(dark);
  return (
    <Shell p={p} title="Tasks">
      {data.empty ? <Empty p={p} message="No open tasks." cta="New checklist" uri="leaf://new?template=checklist" /> : (
        <ListWidget style={{ height: 'match_parent', width: 'match_parent' }}>
          {data.items.map((t) => (
            <FlexWidget key={`${t.noteId}:${t.line}`} style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
              <FlexWidget
                clickAction="COMPLETE_TASK"
                clickActionData={{ noteId: t.noteId, line: t.line, text: t.text }}
                accessibilityLabel={`Complete ${t.label}`}
                style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: p.muted, marginRight: 10 }}
              />
              <FlexWidget {...open(`leaf://note/${t.noteId}`)} style={{ flex: 1, flexDirection: 'column' }}>
                <TextWidget text={t.label} maxLines={1} truncate="END" style={{ fontFamily: SANS, fontSize: 14, color: p.text }} />
                <TextWidget
                  text={[t.overdue ? 'Overdue' : null, t.dueLabel, t.title].filter(Boolean).join(' · ')}
                  maxLines={1} truncate="END"
                  style={{ fontFamily: SANS, fontSize: 13, color: t.overdue ? p.danger : p.muted }}
                />
              </FlexWidget>
            </FlexWidget>
          ))}
          <More p={p} more={data.more} uri="leaf://" />
        </ListWidget>
      )}
    </Shell>
  );
}
