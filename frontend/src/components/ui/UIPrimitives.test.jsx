import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import {
  Button,
  Input,
  Textarea,
  Select,
  Card,
  Panel,
  Badge,
  Modal,
  LoadingSpinner,
  EmptyState,
  ErrorState,
} from './index';

describe('Official Lavender Healthcare UI Primitives', () => {
  describe('Button Component', () => {
    it('renders with children and primary variant by default', () => {
      render(<Button>Click Me</Button>);
      const btn = screen.getByRole('button', { name: /click me/i });
      expect(btn).toBeDefined();
      expect(btn.className).toContain('bg-primary-violet');
    });

    it('renders different visual variants correctly', () => {
      const { rerender } = render(<Button variant="secondary">Secondary</Button>);
      expect(screen.getByRole('button').className).toContain('bg-pale-lilac');

      rerender(<Button variant="plum">Plum</Button>);
      expect(screen.getByRole('button').className).toContain('bg-deep-plum');

      rerender(<Button variant="emergency">Emergency</Button>);
      expect(screen.getByRole('button').className).toContain('bg-emergency');

      rerender(<Button variant="ghost">Ghost</Button>);
      expect(screen.getByRole('button').className).toContain('bg-transparent');
    });

    it('handles click events when active', () => {
      const handleClick = vi.fn();
      render(<Button onClick={handleClick}>Action</Button>);
      fireEvent.click(screen.getByRole('button', { name: /action/i }));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('is disabled and prevents click when disabled or loading', () => {
      const handleClick = vi.fn();
      const { rerender } = render(
        <Button disabled onClick={handleClick}>
          Disabled
        </Button>
      );
      const btn = screen.getByRole('button');
      expect(btn.hasAttribute('disabled')).toBe(true);
      fireEvent.click(btn);
      expect(handleClick).not.toHaveBeenCalled();

      rerender(
        <Button loading onClick={handleClick}>
          Loading
        </Button>
      );
      expect(screen.getByRole('status', { name: /loading/i })).toBeDefined();
      fireEvent.click(screen.getByRole('button'));
      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  describe('Input Component', () => {
    it('renders label, input element, and handles value change', () => {
      const handleChange = vi.fn();
      render(
        <Input
          label="Full Name"
          placeholder="Enter your name"
          onChange={handleChange}
        />
      );
      expect(screen.getByLabelText(/full name/i)).toBeDefined();
      const input = screen.getByPlaceholderText(/enter your name/i);
      fireEvent.change(input, { target: { value: 'Dr. Anahitha' } });
      expect(handleChange).toHaveBeenCalled();
    });

    it('renders accessible error message and aria attributes', () => {
      render(
        <Input
          label="Email Address"
          error="A valid email is required"
        />
      );
      const input = screen.getByLabelText(/email address/i);
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(screen.getByRole('alert')).toBeDefined();
      expect(screen.getByText(/a valid email is required/i)).toBeDefined();
    });
  });

  describe('Textarea Component', () => {
    it('renders textarea with accessible label and helper text', () => {
      render(
        <Textarea
          label="Symptoms Description"
          helperText="Please describe when symptoms began"
        />
      );
      expect(screen.getByLabelText(/symptoms description/i)).toBeDefined();
      expect(screen.getByText(/please describe when symptoms began/i)).toBeDefined();
    });
  });

  describe('Select Component', () => {
    it('renders select with options and handles selection', () => {
      const handleChange = vi.fn();
      render(
        <Select
          label="Primary Concern"
          options={[
            { label: 'General Checkup', value: 'checkup' },
            { label: 'Follow-up', value: 'followup' },
          ]}
          onChange={handleChange}
        />
      );
      const select = screen.getByLabelText(/primary concern/i);
      expect(select).toBeDefined();
      fireEvent.change(select, { target: { value: 'followup' } });
      expect(handleChange).toHaveBeenCalled();
    });
  });

  describe('Card and Panel Components', () => {
    it('renders card with default styles', () => {
      render(<Card>Card content</Card>);
      expect(screen.getByText('Card content')).toBeDefined();
    });

    it('renders interactive card with button role and keyboard accessibility', () => {
      const handleClick = vi.fn();
      render(
        <Card interactive onClick={handleClick}>
          Clickable Card
        </Card>
      );
      const card = screen.getByRole('button');
      expect(card.getAttribute('tabindex')).toBe('0');
      fireEvent.click(card);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('renders Panel with panel styles', () => {
      render(<Panel>Panel content</Panel>);
      const panel = screen.getByText('Panel content');
      expect(panel.className).toContain('bg-pale-lilac');
    });
  });

  describe('Badge Component', () => {
    it('renders badge with correct variant styles', () => {
      const { container } = render(<Badge variant="lavender">Active</Badge>);
      expect(screen.getByText('Active')).toBeDefined();
      expect(container.firstChild.className).toContain('bg-pale-lilac');
    });

    it('renders dot indicator when dot prop is true', () => {
      const { container } = render(
        <Badge variant="emergency" dot>
          Urgent
        </Badge>
      );
      const dot = container.querySelector('.bg-emergency');
      expect(dot).toBeDefined();
    });
  });

  describe('Modal Component', () => {
    it('renders when isOpen is true and dismisses on close button click', () => {
      const handleClose = vi.fn();
      render(
        <Modal
          isOpen={true}
          onClose={handleClose}
          title="Health Confirmation"
          description="Are you sure you want to proceed?"
        >
          Modal body
        </Modal>
      );

      expect(screen.getByRole('dialog')).toBeDefined();
      expect(screen.getByText('Health Confirmation')).toBeDefined();
      expect(screen.getByText('Modal body')).toBeDefined();

      const closeBtn = screen.getByLabelText(/close dialog/i);
      fireEvent.click(closeBtn);
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('does not render when isOpen is false', () => {
      render(
        <Modal isOpen={false} title="Hidden Modal">
          Hidden
        </Modal>
      );
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('triggers onClose when Escape key is pressed', () => {
      const handleClose = vi.fn();
      render(
        <Modal isOpen={true} onClose={handleClose} title="Escape Test">
          Content
        </Modal>
      );

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(handleClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('LoadingSpinner Component', () => {
    it('renders accessible loading spinner with sr-only label', () => {
      render(<LoadingSpinner label="Retrieving records..." />);
      const status = screen.getByRole('status');
      expect(status).toBeDefined();
      expect(screen.getByText('Retrieving records...')).toBeDefined();
    });
  });

  describe('EmptyState Component', () => {
    it('renders title, description, and action button', () => {
      render(
        <EmptyState
          title="No Consultations Found"
          description="You do not have any past consultations logged."
          action={<button>Book Consultation</button>}
        />
      );
      expect(screen.getByText('No Consultations Found')).toBeDefined();
      expect(
        screen.getByText('You do not have any past consultations logged.')
      ).toBeDefined();
      expect(screen.getByRole('button', { name: /book consultation/i })).toBeDefined();
    });
  });

  describe('ErrorState Component', () => {
    it('renders error role and triggers onRetry callback', () => {
      const handleRetry = vi.fn();
      render(
        <ErrorState
          title="Connection Interrupted"
          message="Please verify your internet connection."
          onRetry={handleRetry}
        />
      );
      expect(screen.getByRole('alert')).toBeDefined();
      expect(screen.getByText('Connection Interrupted')).toBeDefined();
      const retryBtn = screen.getByRole('button', { name: /try again/i });
      fireEvent.click(retryBtn);
      expect(handleRetry).toHaveBeenCalledTimes(1);
    });
  });
});
