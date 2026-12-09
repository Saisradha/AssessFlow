# Design System

## Design Principles

AssessFlow follows a clean, professional design language focused on clarity, accessibility, and distraction-free examination experience.

### Core Principles

1. **Clarity Over Decoration**: Remove visual noise to focus attention
2. **Consistent Spacing**: 8px grid system for all layouts
3. **Meaningful Hierarchy**: Typography and spacing guide the eye
4. **Accessible Contrast**: WCAG 2.1 AA compliance minimum
5. **Focused Interaction**: Minimal distractions during exams

## Color Palette

### Light Theme

| Variable | Color | Usage |
|----------|-------|-------|
| `--background` | #F4F4F5 | Page backgrounds |
| `--foreground` | #18181B | Primary text |
| `--card` | #FFFFFF | Card backgrounds |
| `--card-foreground` | #18181B | Card text |
| `--primary` | #2563EB | Primary actions |
| `--primary-foreground` | #FFFFFF | Primary text on primary |
| `--secondary` | #F4F4F5 | Secondary backgrounds |
| `--secondary-foreground` | #18181B | Secondary text |
| `--muted` | #F4F4F5 | Muted backgrounds |
| `--muted-foreground` | #64748B | Muted text |
| `--accent` | #2563EB | Accent highlights |
| `--border` | #E4E4E7 | Borders and dividers |
| `--input` | #E4E4E7 | Input borders |
| `--ring` | #2563EB | Focus rings |

### Dark Theme

| Variable | Color | Usage |
|----------|-------|-------|
| `--background` | #0C0A0F | Page backgrounds |
| `--foreground` | #F4F4F5 | Primary text |
| `--card` | #18181B | Card backgrounds |
| `--card-foreground` | #F4F4F5 | Card text |
| `--primary` | #3B82F6 | Primary actions |
| `--primary-foreground` | #0C0A0F | Primary text on primary |
| `--secondary` | #18181B | Secondary backgrounds |
| `--secondary-foreground` | #F4F4F5 | Secondary text |
| `--muted` | #18181B | Muted backgrounds |
| `--muted-foreground` | #A3A3AA | Muted text |
| `--accent` | #3B82F6 | Accent highlights |
| `--border` | #27272A | Borders and dividers |
| `--input` | #27272A | Input borders |
| `--ring` | #3B82F6 | Focus rings |

## Typography

### Font Stack
- **Primary**: Inter (system fallback: sans-serif)
- **Size**: Variable font sizes via Tailwind
- **Weight**: 400 (Regular), 500 (Medium), 600 (Semi-bold), 700 (Bold)

### Typography Scale

| Token | Size | Line Height | Weight | Usage |
|-------|------|-------------|--------|-------|
| `text-3xl` | 36px | 1.25 | 700 | Page titles |
| `text-2xl` | 32px | 1.25 | 700 | Section titles |
| `text-xl` | 20px | 1.5 | 600 | Card titles |
| `text-lg` | 18px | 1.4 | 500 | Labels |
| `text-base` | 16px | 1.4 | 400 | Body text |
| `text-sm` | 14px | 1.4 | 400 | Captions, hints |
| `text-xs` | 12px | 1.25 | 400 | Utility text |

## Spacing System

AssessFlow uses an 8-point spacing system:

| Token | Pixels | Usage |
|-------|--------|-------|
| `space-1` | 4px | Between icons in groups |
| `space-2` | 8px | Small padding/margins |
| `space-3` | 12px | Between small elements |
| `space-4` | 16px | Standard padding/margins |
| `space-5` | 20px | Between larger elements |
| `space-6` | 24px | Section padding |
| `space-7` | 28px | Between sections |
| `space-8` | 32px | Large section spacing |
| `space-9` | 36px | Page margins |
| `space-10` | 40px | Between major sections |

## Border Radius

| Token | Radius | Usage |
|-------|--------|-------|
| `radius-sm` | 4px | Small elements |
| `radius-md` | 8px | Cards, inputs |
| `radius-lg` | 12px | Modal containers |
| `rounded-full` | 9999px | Pills, badges |

## Shadows

Minimal shadows for subtle depth:

| Token | CSS | Usage |
|-------|-----|-------|
| `shadow-sm` | 0 1px 2px rgba(0,0,0,0.05) | Light elements |
| `shadow-md` | 0 4px 6px rgba(0,0,0,0.1) | Cards |
| `shadow-lg` | 0 10px 15px rgba(0,0,0,0.1) | Modals |
| `shadow-xl` | 0 20px 25px rgba(0,0,0,0.1) | Dialogs |

## Motion & Animations

### Easing Functions
- `ease-in-out`: Standard transitions
- `ease-in`: Entrance animations
- `ease-out`: Exit animations

### Duration
- `duration-150`: Fast interactions
- `duration-200`: Hover states
- `duration-300`: Transitions
- `duration-500`: Modal animations

### Reduced Motion
All animations respect `prefers-reduced-motion` media query.

## Components

### Button

```tsx
<Button variant="default" size="default">Primary Action</Button>
<Button variant="secondary" size="sm">Secondary</Button>
<Button variant="destructive" size="lg">Delete</Button>
<Button variant="outline" size="icon">🔍</Button>
```

### Input

```tsx
<Input placeholder="Enter text" />
<Input type="password" placeholder="Password" />
```

### Card

```tsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Subtitle</CardDescription>
  </CardHeader>
  <CardContent>Content</CardContent>
  <CardFooter>Actions</CardFooter>
</Card>
```

### Badge

```tsx
<Badge variant="default">Default</Badge>
<Badge variant="secondary">Secondary</Badge>
<Badge variant="destructive">Error</Badge>
<Badge variant="outline">Outline</Badge>
```

## Examination Interface Design

### Visual Priorities

1. **Question Content**: Largest visual weight
2. **Answer Options**: Clear hierarchy
3. **Navigation**: Unobtrusive but accessible
4. **Timer**: Always visible but subtle
5. **Status Indicators**: Color-coded but not distracting

### Color Coding for Question States

| State | Background | Border |
|-------|------------|--------|
| Not Visited | Transparent | Transparent |
| Not Answered | Transparent | Accent 10% |
| Answered | Accent 10% | Accent 40% |
| Marked for Review | Transparent | Amber 40% |
| Answered + Marked | Accent 10% | Amber 40% |

### Dark Mode Considerations

During examinations, students can toggle between light and dark themes based on preference. Both themes maintain:
- High contrast for text
- Clear visual hierarchy
- Consistent spacing
- Accessible focus indicators

## Accessibility

### WCAG Compliance

- **Color Contrast**: Minimum 4.5:1 for normal text
- **Keyboard Navigation**: Full tab navigation support
- **Focus Management**: Visible focus rings
- **Screen Reader**: Semantic HTML, ARIA labels
- **Reduced Motion**: Respects user preferences

### Keyboard Shortcuts (Examinations)

| Key | Action |
|-----|--------|
| `Tab` | Navigate to next focusable element |
| `Shift + Tab` | Navigate to previous element |
| `Enter` | Select answer / next question |
| `Space` | Toggle answer selection |
| `M` | Mark for review |
| `Ctrl/Cmd + S` | Save and next |
| `Ctrl/Cmd + F5` | Refresh (no timer reset) |

## Responsive Design

### Breakpoints

| Name | Width | Usage |
|------|-------|-------|
| `xs` | < 640px | Mobile phones |
| `sm` | 640px - 767px | Portrait tablets |
| `md` | 768px - 1023px | Landscape tablets, small laptops |
| `lg` | 1024px - 1279px | Laptops |
| `xl` | 1280px - 1535px | Large laptops, small desktops |
| `2xl` | 1536px+ | Large desktops |

### Examination Layout

**Mobile (Portrait)**
- Single column layout
- Fixed header with timer
- Scrollable question content
- Bottom navigation bar

**Tablet**
- Single column with wider spacing
- Sidebar for question navigation
- Persistent timer

**Desktop**
- Three-column layout
- Question navigation sidebar
- Main question area
- Answer panel on right

## Icons

Using Lucide React icons with consistent weight:

- **Navigation**: ChevronLeft, ChevronRight, Home, Menu
- **Actions**: Plus, Minus, Edit, Delete, Save, Submit
- **Status**: Check, X, AlertCircle, Clock
- **Interface**: Settings, Search, Filter, Download

## Forms

### Validation States

| State | Border Color | Shadow | Icon |
|-------|--------------|--------|------|
| Default | Border Input | None | None |
| Focus | Ring Primary | Ring 2 | None |
| Error | Destructive | Destructive | X |
| Success | Green 600 | Green 200 | Check |

### Input Sizes

| Size | Height | Padding | Font Size |
|------|--------|---------|-----------|
| `sm` | 32px | px-2 py-1 | text-sm |
| `default` | 40px | px-3 py-2 | text-base |
| `lg` | 48px | px-4 py-3 | text-lg |

## Data Display

### Tables

- Sticky headers
- Zebra striping for rows
- Sortable columns
- Export functionality
- Responsive column hiding

### Charts

Using Recharts for data visualization:
- Score distribution histograms
- Section performance radar charts
- Timeline views for monitoring

## Loading States

### Skeleton Loaders

Used for content that takes time to load:
- Card placeholders
- List items
- Table rows

### Spinner

- 40px diameter
- Accent color
- Centered, non-blocking

## Empty States

Each empty state includes:
1. Illustration or icon
2. Clear title
3. Brief description
4. Action button if applicable

Example:
```
┌──────────────────────────────────┐
│                                  │
│          📊 Icon                 │
│                                  │
│         No Results               │
│                                   │
│  Nothing matches your filters    │
│                                   │
│  [ Clear Filters ]   [ Refresh ]  │
│                                  │
└──────────────────────────────────┘
```

## Error States

### Form Errors
- Inline error messages below fields
- Red border around invalid fields
- Clear error description
- Suggestions for correction

### Page Errors
- 404: Not found
- 500: Server error
- 403: Access denied

All with clear messages and recovery options.

## Notifications

### Toasts

- Top-right position
- Auto-dismiss after 5 seconds
- Manual dismiss option
- Action buttons when needed

### Success Messages
- Green background
- Check icon
- Confirmation text

### Error Messages
- Red background
- X icon
- Clear error description
- Retry option when applicable

## Examination Mode

During active examinations:

### Distraction-Free Mode
- Reduced UI elements
- Hidden navigation (except timer)
- Limited colors
- No ads or decorative elements

### Focus Management
- Tab order is logical
- Escape key closes modals
- No new tabs/windows
- Back button disabled

### Visual Changes
- Timer always visible
- Question number prominent
- Answer area clearly defined
- Status indicators subtle