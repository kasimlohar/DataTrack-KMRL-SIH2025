# DataTrack Design System

**Redesigned for Minimal, Clean, Professional Aesthetic**  
Inspired by: Notion, Linear, Superhuman

---

## 🎨 Color Palette

### Primary Colors

| Color Name | HEX Code | RGB | Usage |
|------------|----------|-----|-------|
| **Gray 900** | `#111827` | `17, 24, 39` | Primary text, CTA buttons, icons, dark sections |
| **Gray 600** | `#4B5563` | `75, 85, 99` | Secondary text, descriptions |
| **Gray 500** | `#6B7280` | `107, 114, 128` | Muted text, placeholders |
| **Gray 300** | `#D1D5DB` | `209, 213, 219` | Borders on hover |
| **Gray 200** | `#E5E7EB` | `229, 231, 235` | Default borders, dividers |
| **Gray 100** | `#F3F4F6` | `243, 244, 246` | Icon backgrounds, badges |
| **Gray 50** | `#F9FAFB` | `249, 250, 251` | Section backgrounds |
| **White** | `#FFFFFF` | `255, 255, 255` | Card backgrounds, main background |

### Usage Guidelines

- **Primary Action**: `bg-gray-900 text-white` (e.g., "Get Started" button)
- **Card Backgrounds**: `bg-white border border-gray-200`
- **Section Backgrounds**: Alternate between `bg-white` and `bg-gray-50`
- **Dark Sections**: `bg-gray-900 text-white` (e.g., CTA section)
- **Hover States**: `hover:border-gray-300 hover:shadow-sm`
- **Icon Containers**: `bg-gray-100 group-hover:bg-gray-200`

---

## 📝 Typography System

### Font Family
```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
```

### Type Scale

| Element | Size | Weight | Line Height | CSS Class |
|---------|------|--------|-------------|-----------|
| **Hero Heading** | 60px / 48px | 700 (Bold) | 1.1 | `text-5xl lg:text-6xl font-bold` |
| **Section Heading** | 36px / 30px | 700 (Bold) | 1.2 | `text-4xl lg:text-5xl font-bold` |
| **Card Title** | 18px | 600 (Semibold) | 1.4 | `text-lg font-semibold` |
| **Body Large** | 18px | 400 (Regular) | 1.6 | `text-lg` |
| **Body** | 15px | 400 (Regular) | 1.6 | `text-[15px]` |
| **Body Small** | 14px | 400 (Regular) | 1.5 | `text-sm` |
| **Caption** | 13px | 400 (Regular) | 1.4 | `text-[13px]` |
| **Micro** | 12px | 400 (Regular) | 1.3 | `text-xs` |
| **Section Label** | 14px | 500 (Medium) | 1.4 | `text-sm font-medium` |

### Text Colors

| Usage | Color | Class |
|-------|-------|-------|
| Primary text | Gray 900 | `text-gray-900` |
| Secondary text | Gray 600 | `text-gray-600` |
| Muted text | Gray 500 | `text-gray-500` |
| White text (on dark) | White | `text-white` |
| Gray text (on dark) | Gray 400 | `text-gray-400` |

### Font Smoothing
Always include `antialiased` class on body/root element for optimal text rendering.

---

## 📏 Spacing System

### Base Unit: 4px (0.25rem)

| Name | Value | Tailwind | Usage |
|------|-------|----------|--------|
| **Micro** | 4px | `p-1` / `m-1` | Icon padding, small gaps |
| **Tiny** | 8px | `p-2` / `m-2` | Button padding, tight spacing |
| **Small** | 12px | `p-3` / `m-3` | Badge padding |
| **Base** | 16px | `p-4` / `m-4` | Default gaps |
| **Medium** | 24px | `p-6` / `m-6` | Card padding (compact) |
| **Large** | 32px | `p-8` / `m-8` | Card padding (standard) |
| **XL** | 48px | `p-12` / `m-12` | Section spacing |
| **2XL** | 64px | `p-16` / `m-16` | Large section spacing |
| **3XL** | 96px | `p-24` / `m-24` | Section vertical padding |

### Layout Guidelines

- **Section Padding**: `py-24 px-6 lg:px-8`
- **Container Max Width**: `max-w-7xl mx-auto`
- **Card Padding**: `p-6` (stats cards) or `p-8` (feature cards)
- **Grid Gap**: `gap-4` (steps), `gap-6` (cards), `gap-8` (sections)

---

## 🎭 Components

### Buttons

#### Primary Button
```tsx
<Button className="bg-gray-900 hover:bg-gray-800 text-white h-11 text-[15px] font-medium">
  Get Started
  <ChevronRight className="ml-2 h-4 w-4" />
</Button>
```

**Specs:**
- Background: `bg-gray-900`
- Hover: `hover:bg-gray-800`
- Text: `text-white text-[15px] font-medium`
- Height: `h-11` (44px)
- Border Radius: Default (0.5rem / 8px)

#### Secondary Button (Outline)
```tsx
<Button variant="outline" className="border border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-gray-900 h-11 text-[15px] font-medium">
  Learn More
</Button>
```

**Specs:**
- Border: `border border-gray-200`
- Hover: `hover:border-gray-300 hover:bg-gray-50`
- Text: `text-gray-900 text-[15px] font-medium`
- Height: `h-11` (44px)

### Cards

#### Feature Card
```tsx
<Card className="bg-white border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all duration-200">
  <CardContent className="p-8">
    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-6 group-hover:bg-gray-200 transition-colors">
      <Icon className="h-6 w-6 text-gray-900" />
    </div>
    <h3 className="text-lg font-semibold text-gray-900 mb-2">Title</h3>
    <p className="text-sm text-gray-600">Description text</p>
  </CardContent>
</Card>
```

**Specs:**
- Background: `bg-white`
- Border: `border border-gray-200`
- Hover: `hover:border-gray-300 hover:shadow-sm`
- Padding: `p-8`
- Icon Container: `w-12 h-12 bg-gray-100 rounded-lg`
- Icon Size: `h-6 w-6 text-gray-900`

#### Stat Card
```tsx
<Card className="bg-white border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all duration-200">
  <CardContent className="p-6">
    <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
      <Icon className="h-5 w-5 text-gray-900" />
    </div>
    <div className="text-3xl font-bold text-gray-900 mb-1">99.8%</div>
    <p className="text-sm text-gray-600">Accuracy Rate</p>
  </CardContent>
</Card>
```

**Specs:**
- Padding: `p-6` (more compact)
- Icon Container: `w-10 h-10 bg-gray-100 rounded-lg`
- Number: `text-3xl font-bold text-gray-900`
- Label: `text-sm text-gray-600`

### Badges

#### Label Badge (Section Headers)
```tsx
<div className="inline-block text-sm font-medium text-gray-600 mb-6">
  FEATURES
</div>
```

**Specs:**
- Text: `text-sm font-medium text-gray-600`
- Uppercase: Always uppercase
- Margin: `mb-6` (24px below)

#### Info Badge
```tsx
<Badge className="bg-gray-100 text-gray-900 border-gray-200 text-xs font-medium">
  SIH 2025
</Badge>
```

**Specs:**
- Background: `bg-gray-100`
- Text: `text-gray-900 text-xs font-medium`
- Border: `border-gray-200`

### Icons

#### Icon Sizes
- **Large** (Cards): `h-6 w-6` (24px)
- **Medium** (Buttons): `h-5 w-5` (20px)
- **Small** (Inline): `h-4 w-4` (16px)
- **Micro** (Lists): `h-3 w-3` (12px)

#### Icon Container
```tsx
<div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center group-hover:bg-gray-200 transition-colors">
  <Icon className="h-6 w-6 text-gray-900" strokeWidth={2} />
</div>
```

### Lists

#### Bullet List (Tech Stack)
```tsx
<div className="flex items-center gap-2">
  <div className="w-1.5 h-1.5 bg-gray-900 rounded-full"></div>
  <span className="text-xs text-gray-600">Next.js 15 + TypeScript</span>
</div>
```

**Specs:**
- Bullet: `w-1.5 h-1.5 bg-gray-900 rounded-full`
- Text: `text-xs text-gray-600`
- Gap: `gap-2` (8px)

---

## 🎬 Animations & Transitions

### Hover States

#### Card Hover
```css
transition-all duration-200
hover:border-gray-300 hover:shadow-sm
```

**Specs:**
- Duration: 200ms
- Easing: Default ease (CSS)
- Effect: Border color + subtle shadow

#### Button Hover
```css
hover:bg-gray-800 transition-colors duration-200
```

**Specs:**
- Duration: 200ms
- Easing: Default ease
- Effect: Background color change only

#### Icon Hover
```css
group-hover:bg-gray-200 transition-colors duration-200
```

**Specs:**
- Duration: 200ms
- Effect: Background color only (no scale/rotate)

### Animation Principles

1. **Subtle Over Flashy**: Simple opacity/color changes preferred
2. **Fast Feedback**: 200ms for most interactions
3. **No Transform Effects**: Removed scale, rotate, translate (except arrow icons)
4. **Natural Motion**: Use default easing (no custom cubic-bezier)
5. **Consistent Duration**: Stick to 200ms for all hover states

### Example Arrow Icon Animation
```tsx
<ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform duration-200" />
```

**Only Exception**: Arrows can translate slightly on hover

---

## 📐 Layout Structure

### Navbar
```tsx
<nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
  <div className="max-w-7xl mx-auto px-6 lg:px-8">
    <div className="flex items-center justify-between h-16">
      {/* Logo + Navigation */}
    </div>
  </div>
</nav>
```

**Specs:**
- Height: `h-16` (64px)
- Background: `bg-white/80 backdrop-blur-md`
- Border: `border-b border-gray-200`
- Logo: `w-8 h-8 bg-gray-900 rounded-lg`
- Links: `text-[13px] text-gray-600 hover:text-gray-900`

### Section Layout
```tsx
<section className="py-24 px-6 lg:px-8 bg-white">
  <div className="max-w-7xl mx-auto">
    {/* Section Header */}
    <div className="text-center mb-16">
      <div className="inline-block text-sm font-medium text-gray-600 mb-6">LABEL</div>
      <h2 className="text-4xl lg:text-5xl font-bold mb-4 tracking-tight text-gray-900">Heading</h2>
      <p className="text-lg text-gray-600 max-w-2xl mx-auto">Description</p>
    </div>
    {/* Content */}
  </div>
</section>
```

**Specs:**
- Vertical Padding: `py-24` (96px)
- Horizontal Padding: `px-6 lg:px-8`
- Max Width: `max-w-7xl`
- Header Margin: `mb-16` (64px)

### Grid Layouts

#### Feature Grid (3 columns)
```tsx
<div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
  {/* Cards */}
</div>
```

#### Stat Grid (3 columns)
```tsx
<div className="grid md:grid-cols-3 gap-6">
  {/* Stats */}
</div>
```

#### Process Steps (5 columns)
```tsx
<div className="grid lg:grid-cols-5 gap-4">
  {/* Steps */}
</div>
```

---

## 🎯 Section-Specific Guidelines

### Hero Section
- Background: `bg-white` with subtle `bg-gray-50/50` blur overlay
- Heading: `text-5xl lg:text-6xl font-bold`
- Subheading: `text-lg text-gray-600`
- Button Height: `h-11` (44px)
- Trust badges: Inline text with icons, not cards

### Features Section
- Background: `bg-white`
- Cards: 3-column grid, `gap-6`
- Card padding: `p-8`
- Icon container: `w-12 h-12 bg-gray-100`

### How It Works Section
- Background: `bg-gray-50`
- Steps: 5-column grid on desktop, `gap-4`
- Step numbers: `w-6 h-6 bg-gray-900 rounded-full`
- Connectors: `w-4 h-px bg-gray-200` (subtle gray lines)

### Technology Stack Section
- Background: `bg-gray-50`
- Cards: 3-column grid, `gap-6`
- Tech items: Bullet list with `w-1.5 h-1.5` bullets
- No dark theme (changed from original)

### CTA Section
- Background: `bg-gray-900` (solid dark)
- Text: `text-white` and `text-gray-400`
- Buttons: White primary, outlined secondary
- Trust indicators: `text-2xl` numbers, `text-xs` labels

### Footer
- Background: `bg-white border-t border-gray-200`
- Logo: `w-8 h-8 bg-gray-900 rounded-lg`
- Links: `text-sm text-gray-600 hover:text-gray-900`
- Sections: 4-column grid

---

## ✅ Design Checklist

### Before Implementing
- [ ] Use Inter font family
- [ ] Include `antialiased` class on root
- [ ] Stick to neutral color palette (no gradients)
- [ ] Use consistent spacing scale (4px increments)

### Cards
- [ ] White background with gray-200 border
- [ ] Hover: border-gray-300 + subtle shadow
- [ ] Icon: gray-100 background, no gradients
- [ ] Text: lg semibold title, sm gray-600 description

### Buttons
- [ ] Height: h-11 (44px)
- [ ] Text: text-[15px] font-medium
- [ ] Primary: bg-gray-900 hover:bg-gray-800
- [ ] Secondary: border with gray-200

### Typography
- [ ] Headings: Bold (700) weight
- [ ] Body: Regular (400) weight
- [ ] Section labels: Medium (500), uppercase, gray-600
- [ ] No gradient text effects

### Animations
- [ ] Duration: 200ms
- [ ] Only border/background color changes
- [ ] No scale, rotate effects (except arrows)
- [ ] Use transition-all or transition-colors

---

## 🚫 What to Avoid

1. ❌ **Colorful Gradients**: No `from-indigo-600 to-purple-600`
2. ❌ **Multiple Colors**: Stick to gray scale + one accent (gray-900)
3. ❌ **Complex Animations**: No `group-hover:scale-110 group-hover:rotate-6`
4. ❌ **Large Shadows**: Only subtle `hover:shadow-sm`
5. ❌ **Pulse Effects**: No `animate-pulse` on icons
6. ❌ **Glow Effects**: No blur shadows or rings
7. ❌ **Emoji in Badges**: Use text labels instead
8. ❌ **Thick Borders**: Use 1px borders (`border` not `border-2`)
9. ❌ **Oversized Text**: Reduce heading sizes (4xl-6xl max)
10. ❌ **Heavy Font Weights**: Use 700 max (no "black" 900)

---

## 📱 Responsive Behavior

### Breakpoints
- **Mobile**: < 768px
- **Tablet**: 768px - 1024px
- **Desktop**: > 1024px

### Key Responsive Patterns

#### Typography
```tsx
className="text-4xl lg:text-5xl"  // Heading
className="text-[15px]"            // Body (fixed)
className="text-sm"                // Small text (fixed)
```

#### Grid
```tsx
className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"  // 1 → 2 → 3 cols
className="grid lg:grid-cols-5 gap-4"                 // 1 → 5 cols
```

#### Spacing
```tsx
className="px-6 lg:px-8"  // Horizontal padding
className="py-24"         // Vertical padding (fixed)
```

#### Flexbox Direction
```tsx
className="flex flex-col sm:flex-row gap-3"  // Stack → Row
```

---

## 🎨 Example Component

### Complete Feature Card Example

```tsx
<Card className="bg-white border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all duration-200">
  <CardContent className="p-8">
    {/* Icon */}
    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-6 group-hover:bg-gray-200 transition-colors duration-200">
      <FileText className="h-6 w-6 text-gray-900" strokeWidth={2} />
    </div>
    
    {/* Title */}
    <h3 className="text-lg font-semibold text-gray-900 mb-2">
      Smart Classification
    </h3>
    
    {/* Description */}
    <p className="text-sm text-gray-600">
      AI automatically categorizes documents by type and department with 99.8% accuracy
    </p>
  </CardContent>
</Card>
```

---

## 📚 Resources

### Inspiration
- **Notion**: https://notion.so (calm, minimal, professional)
- **Linear**: https://linear.app (clean typography, subtle animations)
- **Superhuman**: https://superhuman.com (breathable spacing, neutral palette)

### Tools
- **Color Contrast Checker**: https://webaim.org/resources/contrastchecker/
- **Inter Font**: https://fonts.google.com/specimen/Inter
- **Tailwind CSS Docs**: https://tailwindcss.com/docs

---

**Last Updated**: January 2025  
**Version**: 2.0 (Minimal Redesign)  
**Design Philosophy**: Less is more — clean, calm, professional
