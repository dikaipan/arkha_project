# Contributing to ARKHA Dashboard

Thank you for your interest in contributing to ARKHA! This document provides guidelines and instructions for contributing.

## 🌟 Ways to Contribute

- **Bug Reports** - Submit issues for bugs you find
- **Feature Requests** - Suggest new features or improvements
- **Code Contributions** - Submit pull requests
- **Documentation** - Improve or translate documentation
- **Testing** - Test new releases and report issues

## 🐛 Bug Reports

Before submitting a bug report, please:

1. **Search existing issues** to avoid duplicates
2. **Test with the latest version** to ensure the bug still exists
3. **Gather information**:
   - Browser and version
   - Operating system
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots if applicable

Use the bug report template when creating issues.

## 💡 Feature Requests

We welcome feature requests! Please:

1. Check if the feature was already requested
2. Describe the feature clearly
3. Explain why it would be useful
4. Provide examples if possible

## 🔧 Development Setup

### Prerequisites

- Node.js 18+
- npm 9+ or pnpm 8+
- Git

### Getting Started

```bash
# Fork and clone the repository
git clone https://github.com/YOUR-USERNAME/arkha-dashboard.git
cd arkha-dashboard

# Install dependencies
npm install

# Create a branch for your changes
git checkout -b feature/your-feature-name

# Start development server
npm run dev
```

### Project Structure

```
src/
├── components/       # React UI components
├── context/          # React contexts (Auth, Language)
├── lib/              # Utilities and database
│   ├── db.ts         # Dexie IndexedDB setup
│   ├── backup.ts     # Export/import functions
│   └── utils.ts      # Helper functions
├── types.ts          # TypeScript types
└── App.tsx           # Main application
```

### Coding Standards

#### TypeScript

- Use strict mode
- Define types for all functions
- Avoid `any` types
- Use interfaces for objects

```typescript
// ✅ Good
interface Resource {
  id: string;
  name: string;
  stock: number;
  unit: string;
}

// ❌ Bad
const resource: any = { ... };
```

#### React Components

- Use functional components with hooks
- Follow existing file structure
- Use TailwindCSS for styling
- Keep components focused and small

```typescript
// Component structure
export default function ModuleName() {
  // 1. State hooks
  const [state, setState] = useState();
  
  // 2. Context hooks
  const { t } = useLanguage();
  
  // 3. Effects
  useEffect(() => {
    // ...
  }, []);
  
  // 4. Handlers
  const handleClick = () => { };
  
  // 5. Render
  return (
    <div className="...">
      {/* ... */}
    </div>
  );
}
```

#### IndexedDB Operations

- Use Dexie.js liveQuery for reactive data
- Handle errors gracefully
- Provide fallback to localStorage

```typescript
// Use liveQuery for reactive updates
useEffect(() => {
  const subscription = liveQuery(() => getResources()).subscribe({
    next: (data) => setResources(data),
    error: (err) => console.error(err)
  });
  return () => subscription.unsubscribe();
}, []);
```

### Commit Messages

Follow conventional commits:

```
feat: add new feature
fix: resolve bug
docs: update documentation
style: formatting changes
refactor: code restructuring
test: add tests
chore: maintenance tasks
```

Examples:
```
feat(logistics): add burn rate calculation
fix(atlas): correct tile layer fallback
docs(readme): update installation instructions
```

### Pull Request Process

1. **Create a branch** from `main`
2. **Make your changes** following coding standards
3. **Test thoroughly** - all features should work
4. **Update documentation** if needed
5. **Submit PR** with clear description

#### PR Checklist

- [ ] Code follows existing style
- [ ] TypeScript compiles without errors
- [ ] All features still work
- [ ] New features have been tested
- [ ] Documentation updated if needed
- [ ] Commit messages follow convention

### Running Tests

```bash
# TypeScript check
npm run lint

# Build test
npm run build

# Preview production build
npm run preview
```

## 📚 Module Development Guide

### Adding a New Module

1. Create component file in `src/components/`
2. Add navigation item in `src/App.tsx`
3. Add translations in `src/context/LanguageContext.tsx`
4. Create database schema if needed in `src/lib/db.ts`

### Module Template

```typescript
import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export default function NewModule() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [data, setData] = useState([]);

  useEffect(() => {
    // Load data from IndexedDB
  }, []);

  return (
    <div className="space-y-8 pb-12">
      <h2 className="text-xl font-bold">{t('module_title')}</h2>
      {/* Module content */}
    </div>
  );
}
```

## 🌐 Translations

### Adding a Language

1. Add translations to `src/context/LanguageContext.tsx`:

```typescript
export const translations: Translations = {
  // English
  hello: { en: 'Hello', id: 'Halo' },
  // Add more translations...
};
```

2. Update the language selector in `App.tsx` if adding a new language.

## 🔒 Security

### Reporting Security Issues

**Do not** create public issues for security vulnerabilities.

Email security concerns to: [handikajuliansyah.hj@gmail.com]

### Security Best Practices

- Never commit sensitive data (API keys, passwords)
- Use environment variables for secrets
- Sanitize user input
- Validate data before database operations

## 📋 Code of Conduct

### Our Standards

- Be respectful and inclusive
- Welcome newcomers
- Accept constructive criticism
- Focus on what's best for the community

### Enforcement

Unacceptable behavior may result in:
- Warning
- Temporary ban
- Permanent ban

## 📞 Questions?

- Open a discussion on GitHub
- Check existing documentation
- Review closed issues for similar problems

---

Thank you for contributing to ARKHA! 🚀