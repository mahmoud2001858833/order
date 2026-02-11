@extends('layouts.app')

@section('title', __('dashboard.cliq.title'))

@section('content')
<div class="container-fluid">
    <div class="row">

        <!-- LEFT SIDE – FORM CARD -->
        <div class="col-md-8">
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">
                        {{ $cliq ? __('dashboard.cliq.update') : __('dashboard.cliq.create') }}
                    </h3>
                </div>
                <div class="card-body">

                    {{-- SUCCESS MESSAGE --}}
                    @if(session('success'))
                        <div class="alert alert-success">{{ session('success') }}</div>
                    @endif

                    {{-- ERROR MESSAGE --}}
                    @if(session('error'))
                        <div class="alert alert-danger">{{ session('error') }}</div>
                    @endif

                    {{-- FORM --}}
                    <form method="POST" action="{{ route('admin.drivers.cliq.store') }}">
                        @csrf

                        {{-- NAME --}}
                        <div class="form-group">
                            <label for="name">{{ __('dashboard.cliq.account_name') }} *</label>
                            <input type="text" class="form-control @error('name') is-invalid @enderror"
                                id="name" name="name"
                                value="{{ old('name', $cliq->name ?? '') }}"
                                placeholder="e.g., company_account" required>
                            @error('name')
                                <span class="invalid-feedback">{{ $message }}</span>
                            @enderror
                        </div>

                        {{-- DISPLAY NAME --}}
                        <div class="form-group">
                            <label for="display_name">{{ __('dashboard.cliq.display_name') }} *</label>
                            <input type="text" class="form-control @error('display_name') is-invalid @enderror"
                                id="display_name" name="display_name"
                                value="{{ old('display_name', $cliq->display_name ?? '') }}"
                                placeholder="e.g., Company Main Account" required>
                            @error('display_name')
                                <span class="invalid-feedback">{{ $message }}</span>
                            @enderror
                        </div>

                        {{-- PHONE --}}
                        <div class="form-group">
                            <label for="phone">{{ __('dashboard.cliq.phone') }} *</label>
                            <input type="text" class="form-control @error('phone') is-invalid @enderror"
                                id="phone" name="phone"
                                value="{{ old('phone', $cliq->phone ?? '') }}"
                                placeholder="+962791234567" required>
                            @error('phone')
                                <span class="invalid-feedback">{{ $message }}</span>
                            @enderror
                        </div>

                        {{-- DESCRIPTION --}}
                        <div class="form-group">
                            <label for="description">{{ __('dashboard.cliq.description') }}</label>
                            <textarea class="form-control @error('description') is-invalid @enderror"
                                id="description" name="description" rows="3"
                                placeholder="Account purpose and instructions...">{{ old('description', $cliq->description ?? '') }}</textarea>
                        </div>

                        {{-- ACTIVE SWITCH --}}
                        <div class="form-group">
                            <div class="custom-control custom-switch">
                                <input type="checkbox" class="custom-control-input"
                                    id="is_active" name="is_active" value="1"
                                    {{ old('is_active', $cliq->is_active ?? true) ? 'checked' : '' }}>
                                <label class="custom-control-label" for="is_active">
                                    {{ __('dashboard.cliq.active') }}
                                </label>
                            </div>
                        </div>

                        <button type="submit" class="btn btn-primary w-100">
                            {{ $cliq ? __('dashboard.cliq.update') : __('dashboard.cliq.create') }}
                        </button>
                    </form>
                </div>
            </div>
        </div>

        <!-- RIGHT SIDE – ACCOUNT INFO -->
        <div class="col-md-4">
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">{{ __('dashboard.cliq.info') }}</h3>
                </div>
                <div class="card-body">
                    @if($cliq)
                        <div class="alert alert-info">
                            <h5>{{ __('dashboard.cliq.current') }}</h5>
                            <p><strong>{{ __('dashboard.cliq.name') }}:</strong> {{ $cliq->name }}</p>
                            <p><strong>{{ __('dashboard.cliq.display_name') }}:</strong> {{ $cliq->display_name }}</p>
                            <p><strong>{{ __('dashboard.cliq.phone') }}:</strong> {{ $cliq->phone }}</p>
                            <p><strong>{{ __('dashboard.cliq.status') }}:</strong>
                                <span class="badge badge-{{ $cliq->is_active ? 'success' : 'danger' }}">
                                    {{ $cliq->is_active ? __('dashboard.cliq.active') : __('dashboard.cliq.inactive') }}
                                </span>
                            </p>
                            <p><strong>{{ __('dashboard.cliq.last_update') }}:</strong> {{ $cliq->updated_at->format('Y-m-d H:i') }}</p>
                        </div>
                    @else
                        <div class="alert alert-warning">
                            {{ __('dashboard.cliq.no_account') }}
                        </div>
                    @endif
                </div>
            </div>
        </div>

    </div>
</div>
@endsection

@push('plugin-styles')
    <link href="https://cdn.datatables.net/1.11.5/css/jquery.dataTables.min.css" rel="stylesheet"/>
    <link href="https://cdn.datatables.net/1.11.5/css/responsive.dataTables.min.css" rel="stylesheet"/>
@endpush

@push('plugin-scripts')
    <script src="https://cdn.datatables.net/1.11.5/js/jquery.dataTables.min.js"></script>
@endpush
