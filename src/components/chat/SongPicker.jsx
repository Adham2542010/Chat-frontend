import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Music, Check, TrendingUp, History } from 'lucide-react';

const STORAGE_KEY = 'song_search_history';
const MAX_HISTORY = 10;

// Get search history from localStorage
const getSearchHistory = () => {
  try {
    const history = localStorage.getItem(STORAGE_KEY);
    return history ? JSON.parse(history) : [];
  } catch {
    return [];
  }
};

// Save search to history
const saveToHistory = (query) => {
  if (!query.trim()) return;
  try {
    let history = getSearchHistory();
    history = history.filter(q => q.toLowerCase() !== query.toLowerCase());
    history.unshift(query);
    history = history.slice(0, MAX_HISTORY);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {}
};

// Shuffle array
const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Lazy loaded song item with IntersectionObserver
const SongItem = ({ track, isSelected, isPlaying, onSelect, onPlay }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const itemRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '50px' }
    );

    if (itemRef.current) {
      observer.observe(itemRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={itemRef}
      className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
        isSelected ? 'bg-primary/15' : 'hover:bg-muted/50'
      }`}
      onClick={() => onSelect(track)}
    >
      <div className="w-11 h-11 rounded-md flex-shrink-0 bg-muted overflow-hidden">
        {isVisible ? (
          <>
            {!imageLoaded && (
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
              </div>
            )}
            <img
              src={track.album?.cover_small || track.cover}
              alt={track.title}
              className={`w-full h-full object-cover ${imageLoaded ? 'block' : 'hidden'}`}
              onLoad={() => setImageLoaded(true)}
            />
          </>
        ) : (
          <div className="w-full h-full bg-muted" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate text-sm">{track.title}</p>
        <p className="text-xs text-muted-foreground truncate">{track.artist?.name || track.artist}</p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {isSelected && (
          <Check className="w-4 h-4 text-primary" />
        )}
        <div
          onClick={(e) => {
            e.stopPropagation();
            onPlay(track.preview, track.id);
          }}
          className={`play_contain_xs ${isPlaying ? 'trigger' : ''} cursor-pointer`}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          <div className="play_btn_xs">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </div>
    </div>
  );
};

const SongPicker = ({ open, onOpenChange, currentSong, onSelect }) => {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [playing, setPlaying] = useState(null);
  const [selectedTrack, setSelectedTrack] = useState(null);
  const [suggestionType, setSuggestionType] = useState('trending');
  const audioRef = useRef(null);
  const searchTimeoutRef = useRef(null);

  const displayedSelection = selectedTrack !== null ? selectedTrack : currentSong;

  // Load recent searches when modal opens
  useEffect(() => {
    if (open) {
      setRecentSearches(getSearchHistory());
    }
  }, [open]);

  // Fetch a single search query via JSONP
  const fetchDeezerSearch = useCallback((query) => {
    return new Promise((resolve) => {
      const callbackName = `deezerCb_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      
      const timeout = setTimeout(() => {
        delete window[callbackName];
        resolve([]);
      }, 5000);

      window[callbackName] = (data) => {
        clearTimeout(timeout);
        delete window[callbackName];
        const script = document.getElementById(callbackName);
        if (script) script.remove();
        resolve(data.data || []);
      };

      const script = document.createElement('script');
      script.id = callbackName;
      script.src = `https://api.deezer.com/search?q=${encodeURIComponent(query)}&output=jsonp&callback=${callbackName}`;
      script.onerror = () => {
        clearTimeout(timeout);
        delete window[callbackName];
        resolve([]);
      };
      document.body.appendChild(script);
    });
  }, []);

  // Fetch suggestions by mixing multiple recent searches
  const fetchSuggestions = useCallback(async () => {
    setLoadingSuggestions(true);
    const history = getSearchHistory();
    
    let queries = [];
    if (history.length > 0) {
      // Take up to 3 random unique searches from history
      const shuffledHistory = shuffleArray([...history]);
      queries = shuffledHistory.slice(0, Math.min(3, history.length));
      setSuggestionType('history');
    } else {
      // Use trending/popular queries
      const trendingQueries = ['top hits 2024', 'popular songs', 'trending music', 'viral hits', 'best songs 2024'];
      queries = shuffleArray(trendingQueries).slice(0, 3);
      setSuggestionType('trending');
    }

    try {
      // Fetch songs from multiple queries in parallel
      const results = await Promise.all(queries.map(q => fetchDeezerSearch(q)));
      
      // Take songs from each result and mix them
      const allSongs = [];
      const seenIds = new Set();
      
      // Interleave songs from different searches for variety
      const maxPerQuery = Math.ceil(18 / queries.length);
      results.forEach(songs => {
        songs.slice(0, maxPerQuery).forEach(song => {
          if (!seenIds.has(song.id)) {
            seenIds.add(song.id);
            allSongs.push(song);
          }
        });
      });

      // Shuffle the final mix and limit to 15
      setSuggestions(shuffleArray(allSongs).slice(0, 15));
    } catch (error) {
      console.error('Error fetching suggestions:', error);
      setSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  }, [fetchDeezerSearch]);

  // Load suggestions when modal opens
  useEffect(() => {
    if (open) {
      fetchSuggestions();
    }
  }, [open, fetchSuggestions]);

  const searchDeezer = useCallback((query) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    saveToHistory(query);

    const callbackName = `deezerCallback_${Date.now()}`;
    
    window[callbackName] = (data) => {
      setLoading(false);
      if (data.data) {
        setResults(data.data.slice(0, 20));
      } else {
        setResults([]);
      }
      delete window[callbackName];
      const script = document.getElementById(callbackName);
      if (script) script.remove();
    };

    const oldScript = document.getElementById(callbackName);
    if (oldScript) oldScript.remove();

    const script = document.createElement('script');
    script.id = callbackName;
    script.src = `https://api.deezer.com/search?q=${encodeURIComponent(query)}&output=jsonp&callback=${callbackName}`;
    script.onerror = () => {
      setLoading(false);
      setResults([]);
      delete window[callbackName];
    };
    document.body.appendChild(script);
  }, []);

  const handleSearchChange = useCallback((e) => {
    const value = e.target.value;
    setSearch(value);
    
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    searchTimeoutRef.current = setTimeout(() => {
      searchDeezer(value);
    }, 500);
  }, [searchDeezer]);

  const handlePlay = useCallback((previewUrl, trackId) => {
    if (!audioRef.current) return;
    
    if (playing === trackId) {
      audioRef.current.pause();
      setPlaying(null);
    } else {
      audioRef.current.src = previewUrl;
      audioRef.current.play();
      setPlaying(trackId);
    }
  }, [playing]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    
    const handleEnded = () => setPlaying(null);
    audio.addEventListener('ended', handleEnded);
    return () => audio.removeEventListener('ended', handleEnded);
  }, []);

  useEffect(() => {
    if (!open && audioRef.current) {
      audioRef.current.pause();
      setPlaying(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      setSelectedTrack(null);
      setSearch('');
      setResults([]);
      setSuggestions([]);
    }
  }, [open]);

  const handleSelect = useCallback((track) => {
    setSelectedTrack({
      id: track.id,
      title: track.title,
      artist: track.artist?.name || track.artist,
      cover: track.album?.cover_medium || track.cover,
      preview: track.preview
    });
  }, []);

  const handleSave = useCallback(() => {
    if (selectedTrack !== null) {
      onSelect(selectedTrack);
      onOpenChange(false);
    }
  }, [selectedTrack, onSelect, onOpenChange]);

  const showSuggestions = !search.trim() && suggestions.length > 0;
  const showResults = search.trim() && results.length > 0;
  const showNoResults = search.trim() && !loading && results.length === 0;
  const showLoading = loading || loadingSuggestions;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-4 pt-4 pb-3 border-b border-border">
          <DialogTitle className="flex items-center gap-2">
            <Music className="w-5 h-5" />
            Profile Song
          </DialogTitle>
        </DialogHeader>
        
        <div className="px-4 py-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search songs..."
              value={search}
              onChange={handleSearchChange}
              className="pl-9 h-10"
              autoFocus
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 px-4 pb-4">
          {showLoading && !showResults && !showSuggestions ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
            </div>
          ) : showResults ? (
            <div className="space-y-1">
              {results.map((track) => (
                <SongItem
                  key={track.id}
                  track={track}
                  isSelected={displayedSelection?.id === track.id}
                  isPlaying={playing === track.id}
                  onSelect={handleSelect}
                  onPlay={handlePlay}
                />
              ))}
            </div>
          ) : showSuggestions ? (
            <div>
              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <div className="mb-4">
                  <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground">
                    <History className="w-3.5 h-3.5" />
                    <span>Recent searches</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.slice(0, 6).map((query, index) => (
                      <button
                        key={index}
                        onClick={() => {
                          setSearch(query);
                          searchDeezer(query);
                        }}
                        className="px-3 py-1.5 text-xs rounded-full bg-muted hover:bg-muted/80 transition-colors truncate max-w-[150px]"
                      >
                        {query}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggested Songs */}
              <div className="flex items-center gap-2 mb-3 text-xs text-muted-foreground">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Suggested for you</span>
              </div>
              <div className="space-y-1">
                {suggestions.map((track) => (
                  <SongItem
                    key={track.id}
                    track={track}
                    isSelected={displayedSelection?.id === track.id}
                    isPlaying={playing === track.id}
                    onSelect={handleSelect}
                    onPlay={handlePlay}
                  />
                ))}
              </div>
            </div>
          ) : showNoResults ? (
            <div className="text-center py-12 text-muted-foreground">
              No songs found
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              Search for a song to add to your profile
            </div>
          )}
        </div>

        <div className="flex-shrink-0 px-4 py-3 border-t border-border flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSave} disabled={selectedTrack === null}>
            Save
          </Button>
        </div>

        <audio ref={audioRef} className="hidden" />
      </DialogContent>
    </Dialog>
  );
};

export default SongPicker;
